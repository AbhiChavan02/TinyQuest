
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine
import app.models

from app.routers import challenges, auth


# Create FastAPI application
app = FastAPI(
    title="TinyQuest API",
    description="Learning challenge management and authentication API",
    version="1.0.0"
)


# Create database tables
Base.metadata.create_all(bind=engine)


# Allow frontend to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Register API routers
app.include_router(challenges.router)
app.include_router(auth.router)


# Home route
@app.get("/")
def home():
    return {
        "message": "Welcome to TinyQuest!"
    }
