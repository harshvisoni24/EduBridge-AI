"""
Adaptive practice generation via Gemini structured output, with validation
before the caller (Node backend) stores or displays generated questions.
"""
import logging

from app.services.gemini_service import generate_structured_json, GeminiUnavailableError, GeminiTimeoutError

logger = logging.getLogger("edubridge.practice")

REQUIRED_QUESTION_FIELDS = {"text", "type", "correct_answer", "explanation", "concept_tested"}


def _build_prompt(topic_name: str, difficulty: str, count: int, language: str, concept_focus: str | None) -> str:
    focus_line = f"\nFocus specifically on this concept area: {concept_focus}" if concept_focus else ""
    return f"""Generate {count} multiple-choice practice questions for the topic "{topic_name}" at {difficulty} difficulty, in {language}.{focus_line}

Each question must be pedagogically sound, unambiguous, and have exactly one clearly correct answer among 4 options.

Return a JSON object with this exact structure:
{{
  "questions": [
    {{
      "text": "the question text",
      "type": "MULTIPLE_CHOICE",
      "options": ["option A", "option B", "option C", "option D"],
      "correct_answer": "must exactly match one of the options",
      "explanation": "a clear explanation of why the correct answer is correct",
      "concept_tested": "short phrase naming the specific concept",
      "difficulty": "{difficulty}"
    }}
  ]
}}"""


def _validate_question(q: dict) -> bool:
    if not REQUIRED_QUESTION_FIELDS.issubset(q.keys()):
        return False
    if q.get("type") == "MULTIPLE_CHOICE":
        options = q.get("options")
        if not options or not isinstance(options, list) or len(options) < 2:
            return False
        if q["correct_answer"] not in options:
            return False
    if not q["text"].strip() or not q["correct_answer"].strip() or not q["explanation"].strip():
        return False
    return True


def generate_practice_questions(
    topic_name: str, difficulty: str, count: int, language: str, concept_focus: str | None
) -> list[dict]:
    prompt = _build_prompt(topic_name, difficulty, count, language, concept_focus)

    try:
        result = generate_structured_json(prompt, temperature=0.5, max_output_tokens=2048)
    except (GeminiUnavailableError, GeminiTimeoutError) as exc:
        logger.error("Practice generation failed: %s", exc)
        return []

    raw_questions = result.get("questions", [])
    if not isinstance(raw_questions, list):
        logger.error("Gemini practice response missing 'questions' list")
        return []

    validated = [q for q in raw_questions if isinstance(q, dict) and _validate_question(q)]
    if len(validated) < len(raw_questions):
        logger.warning(
            "Discarded %d malformed generated question(s) out of %d",
            len(raw_questions) - len(validated),
            len(raw_questions),
        )

    return validated[:count]
