"""
EduBridge AI — AI/RAG Service configuration.

All configuration is read from environment variables so the service can be
pointed at any remote PostgreSQL instance and any Gemini-API-compatible
model string without code changes.
"""
from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # Server
    ai_service_port: int = 8000
    ai_service_host: str = "0.0.0.0"
    environment: str = "development"

    # Database
    database_url: str = "postgresql://edubridge_user:changeme@localhost:5432/edubridge"

    # Gemini
    gemini_api_key: str = ""
    gemini_model: str = "gemini-1.5-flash"
    gemini_timeout_seconds: int = 30
    gemini_max_retries: int = 2

    # Embeddings
    embedding_model: str = "all-MiniLM-L6-v2"
    embedding_dimension: int = 384

    # RAG / chunking
    chunk_size_tokens: int = 350
    chunk_overlap_tokens: int = 50
    retrieval_top_k: int = 5
    retrieval_min_similarity: float = 0.25

    # CORS
    backend_url: str = "http://localhost:4000"


@lru_cache
def get_settings() -> Settings:
    return Settings()
