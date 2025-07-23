from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Body
from sqlmodel import Session, select
from typing import List
from pydantic import BaseModel
from sqlalchemy import func, delete
from uuid import uuid4
import os
import fitz  # PyMuPDF

from app.models import Course, Enrollment, User, RoleEnum, CourseDocument
from app.database import get_session
from app.auth import get_current_user, require_professor, require_student
from app.vector_store import index_course_chunks, search_course, delete_course_collection
from app.llm import get_llm_response, stream_llm_response
from fastapi.responses import StreamingResponse
from app.models import ChatSession, ChatMessage

router = APIRouter(prefix="/courses", tags=["Courses"])

class CourseOut(BaseModel):
    id: int
    title: str
    description: str
    code: str
    professor_id: int
    professor_name: str
    professor_email: str
    student_count: int

    class Config:
        orm_mode = True

class CourseCreate(BaseModel):
    title: str
    description: str
    join_code: str  # maps to `code` in Course model

@router.post("/create", response_model=Course)
def create_course(course_data: CourseCreate,
                  user: User = Depends(require_professor),
                  session: Session = Depends(get_session)):

    # Prevent duplicate codes
    existing = session.exec(select(Course).where(Course.code == course_data.join_code)).first()
    if existing:
        raise HTTPException(status_code=400, detail="Join code already in use")

    course = Course(
        title=course_data.title,
        description=course_data.description,
        code=course_data.join_code,
        professor_id=user.id
    )

    session.add(course)
    session.commit()
    session.refresh(course)
    return course

@router.get("/my-courses", response_model=List[CourseOut])
def get_my_courses(user: User = Depends(require_professor),
                   session: Session = Depends(get_session)):

    courses = session.exec(select(Course).where(Course.professor_id == user.id)).all()
    course_ids = [course.id for course in courses]

    # Fetch student counts for all courses at once
    counts = session.exec(
        select(Enrollment.course_id, func.count().label("count"))
        .where(Enrollment.course_id.in_(course_ids))
        .group_by(Enrollment.course_id)
    ).all()

    # Map course_id to student count
    count_map = {cid: count for cid, count in counts}

    return [
        CourseOut(
            **course.dict(),
            professor_email=user.email,
            professor_name=f"{user.first_name} {user.last_name}",
            student_count=count_map.get(course.id, 0)
        )
        for course in courses
    ]


class CourseUpdate(BaseModel):
    title: str
    description: str

@router.put("/{course_id}")
def update_course(course_id: int,
                  update: CourseUpdate,
                  user: User = Depends(require_professor),
                  session: Session = Depends(get_session)):
    course = session.get(Course, course_id)
    if not course or course.professor_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized to update this course")

    course.title = update.title
    course.description = update.description
    session.add(course)
    session.commit()
    session.refresh(course)
    return course

@router.delete("/{course_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_course(course_id: int,
                  user: User = Depends(require_professor),
                  session: Session = Depends(get_session)):
    course = session.get(Course, course_id)
    if not course or course.professor_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this course")

    # ✅ Delete all enrollments
    session.exec(delete(Enrollment).where(Enrollment.course_id == course_id))

    # ✅ Delete all chat messages for this course
    chat_sessions = session.exec(select(ChatSession.id).where(ChatSession.course_id == course_id)).all()
    if chat_sessions:
        session.exec(delete(ChatMessage).where(ChatMessage.session_id.in_(chat_sessions)))
        session.exec(delete(ChatSession).where(ChatSession.course_id == course_id))

    # ✅ Delete the vector DB collection
    delete_course_collection(course_id)

    # ✅ Finally delete the course
    session.delete(course)
    session.commit()


def enrich_course(course: Course, session: Session):
    professor = session.get(User, course.professor_id)
    count = session.exec(
        select(func.count()).where(Enrollment.course_id == course.id)
    ).first()

    return CourseOut(
        **course.dict(),
        professor_email=professor.email if professor else "",
        professor_name=f"{professor.first_name} {professor.last_name}" if professor else "Unknown",
        student_count=count or 0
    )


@router.get("/enrolled", response_model=List[CourseOut])
def get_enrolled_courses(user: User = Depends(require_student),
                         session: Session = Depends(get_session)):
    stmt = (
        select(Course)
        .join(Enrollment)
        .where(Enrollment.student_id == user.id)
    )
    courses = session.exec(stmt).all()
    return [enrich_course(course, session) for course in courses]


class JoinCourseRequest(BaseModel):
    join_code: str

@router.post("/join")
def join_course_by_code(
    payload: JoinCourseRequest,
    user: User = Depends(require_student),
    session: Session = Depends(get_session)
):
    course = session.exec(select(Course).where(Course.code == payload.join_code)).first()
    if not course:
        raise HTTPException(status_code=404, detail="Invalid course code")

    existing = session.exec(
        select(Enrollment).where(
            (Enrollment.student_id == user.id) &
            (Enrollment.course_id == course.id)
        )
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="Already enrolled in this course")

    enrollment = Enrollment(student_id=user.id, course_id=course.id)
    session.add(enrollment)
    session.commit()

    return {"msg": f"Successfully joined {course.title}"}



@router.get("/", response_model=List[Course])
def list_all_courses(session: Session = Depends(get_session)):
    return session.exec(select(Course)).all()

@router.post("/{course_id}/enroll")
def enroll_in_course(course_id: int,
                     user: User = Depends(require_student),
                     session: Session = Depends(get_session)):
    # check if course exists
    course = session.get(Course, course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    # check if already enrolled
    existing = session.exec(
        select(Enrollment).where(
            (Enrollment.student_id == user.id) &
            (Enrollment.course_id == course_id)
        )
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="Already enrolled")

    enrollment = Enrollment(student_id=user.id, course_id=course_id)
    session.add(enrollment)
    session.commit()
    return {"msg": f"Enrolled in {course.title}"}

@router.get("/{course_id}/students", response_model=List[User])
def get_enrolled_students(course_id: int,
                          user: User = Depends(require_professor),
                          session: Session = Depends(get_session)):
    course = session.get(Course, course_id)
    if not course or course.professor_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view students in this course")

    stmt = (
        select(User)
        .join(Enrollment, Enrollment.student_id == User.id)
        .where(Enrollment.course_id == course_id)
    )
    return session.exec(stmt).all()

UPLOAD_DIR = "uploaded_docs"
os.makedirs(UPLOAD_DIR, exist_ok=True)

class CourseDocumentOut(BaseModel):
    id: int
    filename: str
    url: str
    course_id: int

    class Config:
        orm_mode = True

@router.post("/{course_id}/documents", response_model=CourseDocumentOut)
def upload_course_document(course_id: int,
                           file: UploadFile = File(...),
                           user: User = Depends(require_professor),
                           session: Session = Depends(get_session)):

    MAX_SIZE_MB = 50
    MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024
    ALLOWED_EXTENSIONS = {"pdf", "ppt", "pptx"}

    ext = file.filename.split('.')[-1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Unsupported file type")

    course = session.get(Course, course_id)
    if not course or course.professor_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized to upload to this course")

    contents = file.file.read()
    if len(contents) > MAX_SIZE_BYTES:
        raise HTTPException(status_code=413, detail=f"File too large. Max size is {MAX_SIZE_MB} MB.")

    unique_name = f"{uuid4().hex}.{ext}"
    path = os.path.join(UPLOAD_DIR, unique_name)

    with open(path, "wb") as f:
        f.write(contents)

    # ✅ Use relative path so frontend can open in browser tab
    url = f"/uploaded_docs/{unique_name}"

    doc = CourseDocument(filename=file.filename, url=url, course_id=course_id)
    session.add(doc)
    session.commit()
    session.refresh(doc)
    chunks = extract_chunks(path)
    index_course_chunks(course_id=course_id, chunks=chunks)

    return doc




@router.get("/{course_id}/documents", response_model=List[CourseDocumentOut])
def get_course_documents(course_id: int,
                         user: User = Depends(require_professor),
                         session: Session = Depends(get_session)):
    course = session.get(Course, course_id)
    if not course or course.professor_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    return session.exec(select(CourseDocument).where(CourseDocument.course_id == course_id)).all()

@router.delete("/documents/{document_id}", status_code=204)
def delete_document(document_id: int,
                    user: User = Depends(require_professor),
                    session: Session = Depends(get_session)):
    doc = session.get(CourseDocument, document_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    course = session.get(Course, doc.course_id)
    if not course or course.professor_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this document")

    try:
        os.remove(doc.url.lstrip("/"))  # Remove file from disk
    except Exception as e:
        print("File deletion failed:", e)

    session.delete(doc)
    session.commit()
    # return JSONResponse(status_code=204, content={})

def extract_chunks(file_path: str) -> list[str]:
    doc = fitz.open(file_path)
    all_text = "\n".join([page.get_text() for page in doc])
    doc.close()

    # Simple paragraph-based splitting (can use sentence/windowed chunking too)
    chunks = [p.strip() for p in all_text.split("\n\n") if len(p.strip()) > 50]
    return chunks

class QueryRequest(BaseModel):
    question: str

class QueryResponse(BaseModel):
    answer: str

@router.post("/{course_id}/query", response_model=QueryResponse)
def query_course_documents(course_id: int,
                           body: QueryRequest,
                           user: User = Depends(get_current_user),
                           session: Session = Depends(get_session)):

    chunks = search_course(course_id=course_id, query=body.question, top_k=5)
    context = "\n".join(chunks)
    answer = get_llm_response(context=context, query=body.question)

    return QueryResponse(answer=answer)

@router.post("/{course_id}/stream-query")
def stream_course_query(course_id: int,
                        body: QueryRequest,
                        user: User = Depends(get_current_user),
                        session: Session = Depends(get_session)):

    chunks = search_course(course_id=course_id, query=body.question, top_k=5)
    context = "\n".join(chunks)

    def stream_gen():
        # Stream LLM tokens first
        for token in stream_llm_response(context=context, query=body.question, source_chunks=chunks):
            yield token

    return StreamingResponse(stream_gen(), media_type="text/plain")

# 1. Start a new chat session
@router.post("/{course_id}/chat-sessions")
def create_chat_session(course_id: int,
                        body: QueryRequest,
                        user: User = Depends(get_current_user),
                        session: Session = Depends(get_session)):

    title = body.question.strip()[:30] or "New Chat"

    chat_session = ChatSession(
        user_id=user.id,
        course_id=course_id,
        title=title
    )
    session.add(chat_session)
    session.commit()
    session.refresh(chat_session)
    return chat_session


# 2. List previous chat sessions for a course
@router.get("/{course_id}/chat-sessions")
def list_chat_sessions(course_id: int,
                       user: User = Depends(get_current_user),
                       session: Session = Depends(get_session)):
    sessions = session.exec(
        select(ChatSession)
        .where(ChatSession.user_id == user.id)
        .where(ChatSession.course_id == course_id)
        .order_by(ChatSession.created_at.desc())
    ).all()
    return sessions


# 3. Get messages from a session
@router.get("/chat-sessions/{session_id}/messages")
def get_chat_messages(session_id: int,
                      user: User = Depends(get_current_user),
                      session: Session = Depends(get_session)):
    chat_session = session.get(ChatSession, session_id)
    if not chat_session or chat_session.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this session")

    messages = session.exec(
        select(ChatMessage).where(ChatMessage.session_id == session_id).order_by(ChatMessage.timestamp)
    ).all()
    return messages


# 4. Post a new user message + stream bot reply
@router.post("/chat-sessions/{session_id}/message")
def stream_chat_message(session_id: int,
                        body: QueryRequest,
                        user: User = Depends(get_current_user),
                        session: Session = Depends(get_session)):

    chat_session = session.get(ChatSession, session_id)
    if not chat_session or chat_session.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    # Save user message
    user_msg = ChatMessage(session_id=session_id, sender="user", text=body.question)
    session.add(user_msg)
    session.commit()

    chunks = search_course(course_id=chat_session.course_id, query=body.question, top_k=5)
    context = "\n".join(chunks)

    def stream_response():
        full_bot_text = ''
        for token in stream_llm_response(context=context, query=body.question, source_chunks=chunks):
            full_bot_text += token
            yield token
        # Save bot reply
        bot_msg = ChatMessage(session_id=session_id, sender="bot", text=full_bot_text)
        session.add(bot_msg)
        session.commit()

    return StreamingResponse(stream_response(), media_type="text/plain")

class ChatTitleUpdate(BaseModel):
    title: str

@router.put("/chat-sessions/{session_id}/title")
def update_chat_title(session_id: int,
                      payload: ChatTitleUpdate,
                      user: User = Depends(get_current_user),
                      session: Session = Depends(get_session)):
    chat_session = session.get(ChatSession, session_id)
    if not chat_session or chat_session.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not allowed")

    chat_session.title = payload.title.strip()[:100]
    session.add(chat_session)
    session.commit()
    return {"msg": "Title updated"}

@router.post("/chat-sessions/{session_id}/generate-title")
def generate_chat_title(session_id: int,
                        user: User = Depends(get_current_user),
                        session: Session = Depends(get_session)):
    chat_session = session.get(ChatSession, session_id)
    if not chat_session or chat_session.user_id != user.id:
        raise HTTPException(status_code=403, detail="Unauthorized")

    messages = session.exec(
        select(ChatMessage)
        .where(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.timestamp)
    ).all()

    text = "\n".join(f"{m.sender}: {m.text}" for m in messages[:5])
    title = get_llm_response(context=text, query="Summarize this chat in 5 words or less")

    chat_session.title = title.strip()
    session.add(chat_session)
    session.commit()
    return {"title": title}

@router.delete("/chat-sessions/{session_id}")
def delete_chat_session(session_id: int,
                        user: User = Depends(get_current_user),
                        session: Session = Depends(get_session)):
    chat_session = session.get(ChatSession, session_id)
    if not chat_session or chat_session.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    session.exec(delete(ChatMessage).where(ChatMessage.session_id == session_id))
    session.delete(chat_session)
    session.commit()
    return {"msg": "Session deleted"}
