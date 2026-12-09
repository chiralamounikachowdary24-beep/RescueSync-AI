import logging
from typing import Optional
from config import get_settings

logger = logging.getLogger("rescuesync-ai.gemini")


def generate_reasoning(prompt: str, fallback_text: str) -> tuple[str, str]:
    """
    Calls Google Gemini API if GEMINI_API_KEY is configured.
    Falls back to deterministic structured reasoning if no key is set or API fails.
    Returns (text, source_label).
    """
    settings = get_settings()
    if not settings.gemini_api_key:
        return fallback_text, "Deterministic_Reasoning_Adapter"

    try:
        from google import genai
        client = genai.Client(api_key=settings.gemini_api_key)
        response = client.models.generate_content(
            model="gemini-2.0-flash",
            contents=prompt,
        )
        if response and response.text:
            return response.text.strip(), "Google_Gemini_API"
    except Exception as exc:
        logger.warning("Gemini API call failed, using deterministic fallback: %s", exc)

    return fallback_text, "Deterministic_Reasoning_Adapter"
