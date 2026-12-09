"""Skolia API. Run from the backend folder with:  uvicorn app.main:app --reload"""
import sys
from pathlib import Path

if not __package__:
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    __package__ = "app"

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from . import models  # noqa: F401  (registers the tables)
from .database import Base, engine
from .routers import courses, learning, users

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Skolia API", version="1.0.0")

# Lets the frontend call the API even if you open it from another port (e.g. Live Server).
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.exception_handler(RequestValidationError)
async def friendly_validation_errors(request: Request, exc: RequestValidationError):
    """Turn Pydantic's error list into one readable sentence for the frontend."""
    messages = []
    for err in exc.errors():
        field = [str(p) for p in err["loc"] if p not in ("body", "query", "path")]
        text = err["msg"].replace("Value error, ", "")
        if field:
            messages.append(f"{field[-1].replace('_', ' ').capitalize()}: {text}.")
        else:
            messages.append(f"{text}.")
    return JSONResponse(status_code=422, content={"detail": " ".join(messages)})


app.include_router(users.router)
app.include_router(courses.router)
app.include_router(learning.router)


@app.get("/health", tags=["System"])
def health():
    return {"status": "ok"}


# Serve the frontend at http://127.0.0.1:8000 (must come after the API routes).
FRONTEND_DIR = Path(__file__).resolve().parents[2] / "frontend"
if FRONTEND_DIR.exists():
    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
