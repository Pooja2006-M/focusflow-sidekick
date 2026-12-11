"""Application configuration loaded from backend/.env."""

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


class Settings:
    """Centralized settings for FocusFlow Sidekick."""

    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"
    MONGODB_URI: str = os.getenv("MONGODB_URI", "mongodb://localhost:27017").strip()
    MONGODB_DB_NAME: str = os.getenv("MONGODB_DB_NAME", "focusflow_sidekick").strip()


settings = Settings()
