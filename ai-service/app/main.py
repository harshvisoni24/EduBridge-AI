"""
EduBridge AI — AI/RAG Service (Python/FastAPI) entry point.

This service is internal-only: it is called exclusively by the Node.js
backend, never directly by the React frontend. Run with:
  uvicorn app.main:app --reload --port 8000
"""
import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import get_settings
from app.routers import ai_routes

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("edubridge.main")

settings = get_settings()

app = FastAPI(
    title="EduBridge AI — AI/RAG Service",
    description="Internal AI service providing grounded RAG doubt-solving, adaptive practice generation, "
    "embeddings, answer analysis, and document ingestion for the EduBridge AI platform.",
    version="1.0.0",
)

# Only the Node backend should call this service. CORS is restricted
# accordingly; browsers are not expected to hit this service directly.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.backend_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.error("Unhandled error on %s %s: %s", request.method, request.url.path, exc)
    return JSONResponse(status_code=500, content={"detail": "An unexpected error occurred in the AI service."})


@app.get("/health")
def health():
    return {
        "success": True,
        "service": "edubridge-ai-service",
        "status": "ok",
        "gemini_model": settings.gemini_model,
        "embedding_model": settings.embedding_model,
        "gemini_configured": bool(settings.gemini_api_key),
    }


app.include_router(ai_routes.router)
