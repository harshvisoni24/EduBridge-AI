"""
Educational document ingestion pipeline:
  PDF -> text extraction -> cleaning -> chunking -> metadata -> embeddings -> pgvector

Uses PyMuPDF (imported as `fitz`) for extraction and a configurable
token-approximate chunking strategy with overlap for better retrieval recall
across chunk boundaries.
"""
import re
import uuid
import logging

import fitz  # PyMuPDF

from app.core.config import get_settings
from app.core.database import db_cursor
from app.services.embedding_service import embed_texts

settings = get_settings()
logger = logging.getLogger("edubridge.ingestion")


def extract_pages(file_path: str) -> list[tuple[int, str]]:
    """Returns a list of (page_number, raw_text) tuples, 1-indexed pages."""
    doc = fitz.open(file_path)
    pages = []
    for i, page in enumerate(doc):
        text = page.get_text("text")
        pages.append((i + 1, text))
    doc.close()
    return pages


def clean_text(text: str) -> str:
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"-\s+", "", text)  # rejoin hyphenated line breaks
    return text.strip()


def approximate_token_count(text: str) -> int:
    # Rough heuristic: ~1.3 tokens per whitespace-separated word for English text.
    return int(len(text.split()) * 1.3)


def chunk_page_text(page_number: int, text: str, chunk_size: int, overlap: int) -> list[dict]:
    """
    Splits cleaned page text into overlapping chunks sized by approximate
    token count. A simple word-based sliding window keeps the implementation
    dependency-light while remaining effective for retrieval.
    """
    words = text.split()
    if not words:
        return []

    # Convert token targets to an approximate word count (inverse of the 1.3 heuristic)
    words_per_chunk = max(20, int(chunk_size / 1.3))
    words_overlap = max(0, int(overlap / 1.3))

    chunks = []
    start = 0
    while start < len(words):
        end = min(start + words_per_chunk, len(words))
        chunk_words = words[start:end]
        chunk_text = " ".join(chunk_words)
        if chunk_text.strip():
            chunks.append({"page_number": page_number, "content": chunk_text})
        if end == len(words):
            break
        start = end - words_overlap if end - words_overlap > start else end

    return chunks


def ingest_pdf(document_id: str, file_path: str, default_topic_id: str | None = None) -> dict:
    """
    Full ingestion pipeline for one PDF. Deletes any pre-existing chunks for
    this document_id (safe to re-run), then extracts, cleans, chunks,
    embeds, and stores new chunks with embeddings in `document_chunks`.
    """
    pages = extract_pages(file_path)
    page_count = len(pages)

    all_chunks: list[dict] = []
    for page_number, raw_text in pages:
        cleaned = clean_text(raw_text)
        if not cleaned:
            continue
        page_chunks = chunk_page_text(
            page_number, cleaned, settings.chunk_size_tokens, settings.chunk_overlap_tokens
        )
        all_chunks.extend(page_chunks)

    if not all_chunks:
        logger.warning("No extractable text found in document %s", document_id)
        with db_cursor() as cur:
            cur.execute('DELETE FROM document_chunks WHERE "documentId" = %s', (document_id,))
        return {"chunk_count": 0, "page_count": page_count}

    texts = [c["content"] for c in all_chunks]
    embeddings = embed_texts(texts)

    with db_cursor() as cur:
        # Clear any previous chunks for idempotent re-ingestion
        cur.execute('DELETE FROM document_chunks WHERE "documentId" = %s', (document_id,))

        for idx, (chunk, embedding) in enumerate(zip(all_chunks, embeddings)):
            chunk_id = str(uuid.uuid4())
            token_count = approximate_token_count(chunk["content"])
            cur.execute(
                """
                INSERT INTO document_chunks
                    (id, "documentId", "topicId", "chunkIndex", content, "pageNumber",
                     chapter, "tokenCount", embedding, "createdAt")
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, NOW())
                """,
                (
                    chunk_id,
                    document_id,
                    default_topic_id,
                    idx,
                    chunk["content"],
                    chunk["page_number"],
                    None,
                    token_count,
                    embedding,
                ),
            )

        cur.execute(
            'UPDATE educational_documents SET "chunkCount" = %s, "pageCount" = %s, "updatedAt" = NOW() WHERE id = %s',
            (len(all_chunks), page_count, document_id),
        )

    logger.info("Ingested document %s: %d chunks across %d pages", document_id, len(all_chunks), page_count)
    return {"chunk_count": len(all_chunks), "page_count": page_count}
