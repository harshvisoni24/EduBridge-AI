"""
RAG retrieval: given a query, embed it locally and rank `document_chunks`
by cosine similarity computed in Python with numpy.

No pgvector extension is required: embeddings are stored as plain Postgres
float arrays (double precision[]). Candidate chunks are fetched from
Postgres, then scored and ranked in-process. This is appropriate for a
hackathon-scale knowledge base (hundreds to low thousands of chunks); if the
corpus grows much larger, this is the place to reintroduce a proper ANN
index (e.g. pgvector) without touching the rest of the RAG pipeline.
"""
import logging

import numpy as np

from app.core.config import get_settings
from app.core.database import db_cursor
from app.services.embedding_service import embed_single

settings = get_settings()
logger = logging.getLogger("edubridge.retrieval")

_CANDIDATE_QUERY = """
    SELECT
        dc.id AS chunk_id,
        dc.content,
        dc."pageNumber" AS page_number,
        dc.chapter,
        dc.embedding,
        ed.title AS source_title,
        ed."authorOrg" AS author_org,
        ed."sourceUrl" AS source_url
    FROM document_chunks dc
    JOIN educational_documents ed ON ed.id = dc."documentId"
    WHERE cardinality(dc.embedding) > 0
    {topic_filter}
"""


def _fetch_candidates(topic_id: str | None) -> list[dict]:
    params: list = []
    topic_filter = ""
    if topic_id:
        topic_filter = 'AND dc."topicId" = %s'
        params.append(topic_id)

    with db_cursor() as cur:
        cur.execute(_CANDIDATE_QUERY.format(topic_filter=topic_filter), params)
        return cur.fetchall()


def _cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    denom = np.linalg.norm(a) * np.linalg.norm(b)
    if denom == 0:
        return 0.0
    return float(np.dot(a, b) / denom)


def _score_and_rank(rows: list[dict], query_vec: np.ndarray, top_k: int) -> list[dict]:
    scored = []
    for r in rows:
        emb = r.get("embedding")
        if not emb:
            continue
        similarity = _cosine_similarity(query_vec, np.array(emb, dtype=np.float32))
        if similarity >= settings.retrieval_min_similarity:
            row = dict(r)
            row.pop("embedding", None)
            row["similarity"] = similarity
            scored.append(row)

    scored.sort(key=lambda r: r["similarity"], reverse=True)
    return scored[:top_k]


def retrieve_relevant_chunks(query: str, topic_id: str | None = None, top_k: int | None = None) -> list[dict]:
    """
    Returns the most relevant document chunks for a query, each annotated
    with a cosine similarity score and the parent document's citation
    metadata (title, author/org, source URL). Chunks below
    RETRIEVAL_MIN_SIMILARITY are excluded so the caller can honestly report
    "insufficient context" rather than forcing a low-quality citation.
    """
    top_k = top_k or settings.retrieval_top_k
    query_vec = np.array(embed_single(query), dtype=np.float32)

    rows = _fetch_candidates(topic_id)
    results = _score_and_rank(rows, query_vec, top_k)

    if not results and topic_id:
        # Fall back to a subject-wide search (no topic filter) before giving up
        logger.info("No topic-scoped chunks met similarity threshold; retrying without topic filter")
        rows = _fetch_candidates(None)
        results = _score_and_rank(rows, query_vec, top_k)

    return results