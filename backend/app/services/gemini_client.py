from google import genai
from google.genai import types

from app.config import settings


def is_gemini_configured() -> bool:
    return bool(settings.gemini_api_key and settings.gemini_api_key.strip())


def generate_text(prompt: str, system_instruction: str | None = None) -> str | None:
    if not is_gemini_configured():
        return None
    try:
        client = genai.Client(api_key=settings.gemini_api_key.strip())
        config = {"system_instruction": system_instruction} if system_instruction else None
        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=prompt,
            config=config,
        )
        return (response.text or "").strip()
    except Exception as exc:
        print(f"[Breadcrumb] Gemini API error (falling back to safe template): {exc}")
        return None


def generate_from_image(
    image_bytes: bytes,
    mime_type: str,
    prompt: str,
    system_instruction: str | None = None,
) -> str | None:
    if not is_gemini_configured():
        return None
    try:
        client = genai.Client(api_key=settings.gemini_api_key.strip())
        config = {"system_instruction": system_instruction} if system_instruction else None
        image_part = types.Part.from_bytes(data=image_bytes, mime_type=mime_type)
        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=[image_part, prompt],
            config=config,
        )
        return (response.text or "").strip()
    except Exception as exc:
        print(f"[Breadcrumb] Gemini Vision error: {exc}")
        return None
