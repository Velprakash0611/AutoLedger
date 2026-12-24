from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path
from typing import Any

import yaml
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent

load_dotenv(BACKEND_DIR / ".env")


def _resolve_config_path() -> Path:
    env_path = os.getenv("CONFIG_PATH")
    if env_path:
        candidate = Path(env_path)
        if not candidate.is_absolute():
            candidate = (BACKEND_DIR / candidate).resolve()
        if candidate.exists():
            return candidate
    return PROJECT_ROOT / "config.yaml"


@lru_cache(maxsize=1)
def get_config() -> dict[str, Any]:
    config_path = _resolve_config_path()
    if config_path.exists():
        with config_path.open("r", encoding="utf-8") as fh:
            data = yaml.safe_load(fh) or {}
    else:
        data = {}

    app_cfg = data.setdefault("app", {})
    if os.getenv("APP_ENV"):
        app_cfg["environment"] = os.getenv("APP_ENV")
    if os.getenv("APP_VERSION"):
        app_cfg["version"] = os.getenv("APP_VERSION")

    server_cfg = data.setdefault("server", {})
    if os.getenv("CORS_ORIGINS"):
        server_cfg["cors_origins"] = [
            origin.strip()
            for origin in os.getenv("CORS_ORIGINS", "").split(",")
            if origin.strip()
        ]

    return data


def get_database_url() -> str:
    raw = os.getenv("DATABASE_URL", "").strip()
    if not raw:
        raise RuntimeError(
            "DATABASE_URL is not configured. Copy backend/.env.example to backend/.env "
            "and set your Neon PostgreSQL connection string."
        )
    # Normalize postgres:// or postgresql:// to SQLAlchemy psycopg v3 dialect.
    if raw.startswith("postgres://"):
        return "postgresql+psycopg://" + raw[len("postgres://"):]
    if raw.startswith("postgresql://"):
        return "postgresql+psycopg://" + raw[len("postgresql://"):]
    return raw


def get_public_config() -> dict[str, Any]:
    cfg = get_config()
    return {
        "app": cfg.get("app", {}),
        "locale": cfg.get("locale", {}),
        "mileage": cfg.get("mileage", {}),
        "options": cfg.get("options", {}),
        "ui": cfg.get("ui", {}),
    }
