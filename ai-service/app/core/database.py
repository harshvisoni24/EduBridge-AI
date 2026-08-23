"""
Database access layer for the AI service.

The Node/Express backend owns the Prisma schema and all writes to
application tables (users, doubts, mastery, etc.). The Python AI service
connects to the SAME PostgreSQL database (via DATABASE_URL) but only reads
and writes to the RAG-related tables it owns operationally at ingestion/
retrieval time: `document_chunks` (embeddings) and read-only lookups needed
for retrieval. This keeps a single source of truth for the schema (Prisma)
while allowing Python to do what it's best at: embeddings and vector search.

Embeddings are stored as plain Postgres float arrays (double precision[]),
so no pgvector extension or adapter is required — psycopg natively adapts
Python lists to/from Postgres arrays.
"""
import psycopg
from psycopg.rows import dict_row
from contextlib import contextmanager

from app.core.config import get_settings

settings = get_settings()


def get_connection() -> psycopg.Connection:
    conn = psycopg.connect(settings.database_url, row_factory=dict_row, autocommit=True)
    return conn


@contextmanager
def db_cursor():
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            yield cur
    finally:
        conn.close()