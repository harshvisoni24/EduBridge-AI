"""
Local embedding generation using Sentence Transformers.

Using a local embedding model keeps Gemini API usage reserved for
generation/reasoning tasks (explanations, practice generation, misconception
analysis), which is both cost-effective and appropriate for a free-tier
Gemini API key. The model is downloaded once on first run and cached locally
by the `sentence-transformers` library (respects HF_HOME / default cache dir).
"""
from functools import lru_cache
from sentence_transformers import SentenceTransformer

from app.core.config import get_settings

settings = get_settings()


@lru_cache
def get_embedding_model() -> SentenceTransformer:
    return SentenceTransformer(settings.embedding_model)


def embed_texts(texts: list[str]) -> list[list[float]]:
    if not texts:
        return []
    model = get_embedding_model()
    vectors = model.encode(texts, normalize_embeddings=True, show_progress_bar=False)
    return [v.tolist() for v in vectors]


def embed_single(text: str) -> list[float]:
    return embed_texts([text])[0]
