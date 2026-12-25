
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.services.rate_limiter import limiter
from app.routers import challenges, auth


# Create FastAPI application
app = FastAPI(
    title="TinyQuest API",
    description="Learning challenge management and authentication API",
    version="1.0.0",
)


# Configure rate limiter
app.state.limiter = limiter

app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler,
)


# Allow frontend to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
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
