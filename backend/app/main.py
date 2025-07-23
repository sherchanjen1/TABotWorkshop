from fastapi import FastAPI
from app import auth, database, models, courses
from sqlmodel import SQLModel
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

app = FastAPI()

# 🔧 Point to the correct absolute path of `uploaded_docs` in `backend/uploaded_docs`
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # this gets `backend/`
UPLOAD_DIR = os.path.join(BASE_DIR, "uploaded_docs")

# ✅ Mount static files from the correct folder
app.mount("/uploaded_docs", StaticFiles(directory=UPLOAD_DIR), name="uploaded_docs")

@app.on_event("startup")
def on_startup():
    SQLModel.metadata.create_all(database.engine)

# Allow frontend (React) to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://10.0.0.217:3000"  # ← Add this line
    ],  # Adjust this if your frontend runs on a different domain/port
    allow_credentials=True,
    allow_methods=["*"],  # Allow GET, POST, PUT, DELETE, OPTIONS etc.
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(courses.router)
