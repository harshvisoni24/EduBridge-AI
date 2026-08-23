"""
Gemini API integration — isolated in this single module so the model
identity (GEMINI_MODEL) and API key handling never leak into other parts of
the codebase. All Gemini calls in the application go through this module.
"""
import json
import logging
from typing import Optional

import google.generativeai as genai
from tenacity import retry, stop_after_attempt, wait_fixed, retry_if_exception_type

from app.core.config import get_settings

settings = get_settings()
logger = logging.getLogger("edubridge.gemini")

_configured = False


def _ensure_configured():
    global _configured
    if not _configured:
        if not settings.gemini_api_key:
            logger.warning(
                "GEMINI_API_KEY is not set. AI generation calls will fail until it is "
                "configured in ai-service/.env — see README for instructions."
            )
        else:
            genai.configure(api_key=settings.gemini_api_key)
        _configured = True


class GeminiUnavailableError(Exception):
    """Raised when Gemini cannot be reached or is not configured."""


class GeminiTimeoutError(Exception):
    """Raised when a Gemini call exceeds the configured timeout."""


def _get_model():
    _ensure_configured()
    if not settings.gemini_api_key:
        raise GeminiUnavailableError(
            "GEMINI_API_KEY is not configured. Add it to ai-service/.env (see README "
            "'ENVIRONMENT VARIABLES' section for how to obtain a key from Google AI Studio)."
        )
    return genai.GenerativeModel(settings.gemini_model)


@retry(
    stop=stop_after_attempt(3),
    wait=wait_fixed(1),
    retry=retry_if_exception_type(TimeoutError),
    reraise=True,
)
def generate_text(prompt: str, temperature: float = 0.4, max_output_tokens: int = 1024) -> str:
    """Generate free-form text from Gemini with graceful failure handling."""
    try:
        model = _get_model()
        response = model.generate_content(
            prompt,
            generation_config=genai.types.GenerationConfig(
                temperature=temperature,
                max_output_tokens=max_output_tokens,
            ),
            request_options={"timeout": settings.gemini_timeout_seconds},
        )
        if not response.candidates:
            raise GeminiUnavailableError("Gemini returned no candidates for this prompt.")
        return response.text.strip()
    except GeminiUnavailableError:
        raise
    except Exception as exc:  # noqa: BLE001 — deliberately broad: many SDK-specific error types
        message = str(exc)
        if "timeout" in message.lower() or "deadline" in message.lower():
            raise GeminiTimeoutError(f"Gemini request timed out after {settings.gemini_timeout_seconds}s") from exc
        logger.error("Gemini generation failed: %s", message)
        raise GeminiUnavailableError(f"Gemini API error: {message}") from exc


def generate_structured_json(prompt: str, temperature: float = 0.3, max_output_tokens: int = 2048) -> dict:
    """
    Generate JSON output from Gemini and parse/validate it. Raises
    GeminiUnavailableError (with details) if the model does not return
    parseable JSON, so callers can fail gracefully rather than store
    malformed data.
    """
    json_instruction = (
        "\n\nRespond with ONLY valid JSON. Do not include markdown code fences, "
        "explanations, or any text outside the JSON object."
    )
    raw = generate_text(prompt + json_instruction, temperature=temperature, max_output_tokens=max_output_tokens)

    cleaned = raw.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`")
        if cleaned.lower().startswith("json"):
            cleaned = cleaned[4:]
    cleaned = cleaned.strip()

    try:
        return json.loads(cleaned)
    except json.JSONDecodeError as exc:
        logger.error("Gemini returned non-JSON output: %s", raw[:500])
        raise GeminiUnavailableError(
            "The AI model returned an improperly formatted response. Please try again."
        ) from exc
