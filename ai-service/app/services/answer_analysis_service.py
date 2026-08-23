"""
Analyzes a single student answer for correctness and, when incorrect, asks
Gemini for a short, specific hint about the likely misconception behind the
wrong answer (used to enrich teacher-facing misconception detection).
"""
import logging

from app.services.gemini_service import generate_text, GeminiUnavailableError, GeminiTimeoutError

logger = logging.getLogger("edubridge.analyze_answer")


def analyze_answer(question_text: str, correct_answer: str, student_answer: str, explanation: str) -> dict:
    is_correct = student_answer.strip().lower() == correct_answer.strip().lower()

    if is_correct:
        return {"is_correct": True, "misconception_hint": None}

    prompt = f"""A student answered a question incorrectly.

Question: {question_text}
Correct answer: {correct_answer}
Student's answer: {student_answer}
Reference explanation: {explanation}

In one short sentence (under 20 words), describe the most likely misconception that led to this specific
incorrect answer. Be specific and pedagogically useful, not generic. Respond with only the sentence, no preamble."""

    try:
        hint = generate_text(prompt, temperature=0.3, max_output_tokens=100)
    except (GeminiUnavailableError, GeminiTimeoutError) as exc:
        logger.warning("Misconception hint generation failed, continuing without it: %s", exc)
        hint = None

    return {"is_correct": False, "misconception_hint": hint}
