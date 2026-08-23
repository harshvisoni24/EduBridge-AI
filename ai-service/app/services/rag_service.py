"""
RAG orchestration: Student Question -> Query Processing -> Query Embedding ->
pgvector Similarity Search -> Relevant Chunks -> Student Context -> Gemini ->
Personalized Explanation -> Citations.

This module is the heart of the "grounded AI doubt solver". It NEVER lets
Gemini fabricate a citation: citations are only ever built from chunks that
were actually retrieved from the knowledge base. If retrieval finds nothing
sufficiently relevant, the response honestly says so instead of inventing a
source.
"""
import logging

from app.services.retrieval_service import retrieve_relevant_chunks
from app.services.gemini_service import generate_text, GeminiUnavailableError, GeminiTimeoutError
from app.core.config import get_settings

settings = get_settings()
logger = logging.getLogger("edubridge.rag")

DIFFICULTY_GUIDANCE = {
    "BEGINNER": (
        "Use simple, everyday vocabulary. Break the explanation into small, clearly numbered steps. "
        "Use a relatable analogy where possible. Avoid formal jargon and complex notation."
    ),
    "INTERMEDIATE": (
        "Provide a moderately detailed explanation with clear steps and at least one worked example. "
        "You may use standard subject terminology, but briefly define any less common terms."
    ),
    "ADVANCED": (
        "You may use formal terminology, symbolic notation, and deeper reasoning. Explain the underlying "
        "principle, not just the mechanical steps, and note edge cases or common extensions where relevant."
    ),
}

LANGUAGE_NAMES = {
    "ENGLISH": "English",
    "HINDI": "Hindi (हिन्दी)",
    "GUJARATI": "Gujarati (ગુજરાતી)",
}


def _build_prompt(
    question_text: str,
    context_chunks: list[dict],
    language: str,
    difficulty: str,
    student_level: str,
    student_mastery: dict[str, float],
    recent_mistakes: list[str],
) -> str:
    context_block = "\n\n".join(
        f"[Source {i+1}] {c['source_title']}"
        + (f", page {c['page_number']}" if c.get("page_number") else "")
        + f":\n{c['content']}"
        for i, c in enumerate(context_chunks)
    )

    mastery_block = (
        ", ".join(f"{topic}: {pct:.0f}%" for topic, pct in student_mastery.items())
        or "No mastery data yet."
    )
    mistakes_block = "\n".join(f"- {m}" for m in recent_mistakes) or "None recorded."

    difficulty_guidance = DIFFICULTY_GUIDANCE.get(difficulty, DIFFICULTY_GUIDANCE["INTERMEDIATE"])
    language_name = LANGUAGE_NAMES.get(language, "English")

    prompt = f"""You are EduBridge AI, a trustworthy, grounded educational tutor for a student in {student_level}.

A student asked: "{question_text}"

Use ONLY the following retrieved educational source material as the factual basis for your explanation.
Do not introduce facts, formulas, or examples that are not supported by this material or standard,
well-established curriculum knowledge directly related to it.

=== RETRIEVED SOURCE MATERIAL ===
{context_block}
=== END SOURCE MATERIAL ===

Student context (use this to personalize tone and starting point, not to change facts):
- Current topic mastery levels: {mastery_block}
- Recent mistakes: {mistakes_block}

Instructions:
- Respond in {language_name}.
- Difficulty level: {difficulty}. {difficulty_guidance}
- Give a clear, step-by-step explanation directly answering the student's question.
- If the retrieved material is genuinely insufficient to answer confidently, say so honestly rather than guessing.
- Do not mention "Source 1", "Source 2" etc. by that label in your answer — write it as a natural explanation.
- Keep the tone encouraging and educational, never condescending.
"""
    return prompt


def answer_doubt(
    question_text: str,
    topic_id: str | None,
    topic_name: str | None,
    language: str,
    difficulty: str,
    student_level: str,
    student_mastery: dict[str, float],
    recent_mistakes: list[str],
) -> dict:
    # Step 1-3: query processing + embedding + pgvector similarity search
    search_query = f"{topic_name + ': ' if topic_name else ''}{question_text}"
    chunks = retrieve_relevant_chunks(search_query, topic_id=topic_id)

    if not chunks:
        return {
            "explanation_text": (
                "I looked through the knowledge base but couldn't find sufficient supporting material "
                "to give you a properly grounded, cited explanation for this question yet. Rather than "
                "guessing, I want to be upfront about that. Try asking your teacher, or check back after "
                "more educational content has been added to the knowledge base for this topic."
            ),
            "had_sufficient_context": False,
            "model_used": settings.gemini_model,
            "citations": [],
        }

    prompt = _build_prompt(
        question_text, chunks, language, difficulty, student_level, student_mastery, recent_mistakes
    )

    try:
        explanation = generate_text(prompt, temperature=0.4, max_output_tokens=1200)
    except (GeminiUnavailableError, GeminiTimeoutError) as exc:
        logger.error("Gemini call failed while answering doubt: %s", exc)
        return {
            "explanation_text": (
                "I found relevant material in the knowledge base, but the AI generation service is "
                "temporarily unavailable, so I can't produce a personalized explanation right now. "
                "Please try again in a moment. (Technical detail: " + str(exc) + ")"
            ),
            "had_sufficient_context": True,
            "model_used": settings.gemini_model,
            "citations": [],
        }

    citations = [
        {
            "chunk_id": c["chunk_id"],
            "source_title": c["source_title"],
            "author_org": c.get("author_org"),
            "page_number": c.get("page_number"),
            "source_url": c.get("source_url"),
            "snippet": c["content"][:220] + ("..." if len(c["content"]) > 220 else ""),
        }
        for c in chunks
    ]

    return {
        "explanation_text": explanation,
        "had_sufficient_context": True,
        "model_used": settings.gemini_model,
        "citations": citations,
    }
