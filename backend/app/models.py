from sqlmodel import SQLModel, Field, Relationship
from typing import Optional, List
from enum import Enum
from datetime import datetime

class RoleEnum(str, Enum):
    PROFESSOR = "professor"
    STUDENT = "student"

class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(unique=True)
    password_hash: str
    role: RoleEnum
    first_name: str
    last_name: str
    

    # Relationships
    courses: List["Course"] = Relationship(back_populates="professor")
    enrollments: List["Enrollment"] = Relationship(back_populates="student")
    chat_sessions: List["ChatSession"] = Relationship(back_populates="user")


class Course(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    title: str
    code: str
    description: Optional[str] = None
    professor_id: int = Field(foreign_key="user.id")

    professor: Optional["User"] = Relationship(back_populates="courses")
    enrollments: List["Enrollment"] = Relationship(back_populates="course")
    chat_sessions: List["ChatSession"] = Relationship(back_populates="course")


class Enrollment(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    student_id: int = Field(foreign_key="user.id")
    course_id: int = Field(foreign_key="course.id")

    student: Optional["User"] = Relationship(back_populates="enrollments")
    course: Optional["Course"] = Relationship(back_populates="enrollments")

class CourseDocument(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    filename: str
    url: str  # file path or public S3 URL
    course_id: int = Field(foreign_key="course.id")

class ChatSession(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    course_id: int = Field(foreign_key="course.id")
    title: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    user: Optional["User"] = Relationship(back_populates="chat_sessions")
    course: Optional["Course"] = Relationship(back_populates="chat_sessions")


class ChatMessage(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    session_id: int = Field(foreign_key="chatsession.id")
    sender: str  # 'user' or 'bot'
    text: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

