from __future__ import annotations

from collections.abc import Generator
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_config, get_database_url


class Base(DeclarativeBase):
    pass


_engine = None
_SessionLocal = None


def get_engine():
    global _engine
    if _engine is None:
        cfg = get_config()
        db_cfg = cfg.get("database", {})
        url = get_database_url()
        connect_args = {}
        if url.startswith("postgresql") and db_cfg.get("require_ssl_for_remote", True):
            if "localhost" not in url and "127.0.0.1" not in url and "sslmode=" not in url:
                connect_args["sslmode"] = "require"

        engine_kwargs = {
            "pool_pre_ping": bool(db_cfg.get("pool_pre_ping", True)),
            "connect_args": connect_args,
        }
        if not url.startswith("sqlite"):
            engine_kwargs["pool_size"] = int(db_cfg.get("pool_size", 5))
            engine_kwargs["max_overflow"] = int(db_cfg.get("max_overflow", 5))
            engine_kwargs["pool_recycle"] = int(db_cfg.get("pool_recycle_seconds", 300))

        _engine = create_engine(url, **engine_kwargs)
    return _engine


def get_session_factory():
    global _SessionLocal
    if _SessionLocal is None:
        _SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=get_engine())
    return _SessionLocal


def get_db() -> Generator[Session, None, None]:
    session_factory = get_session_factory()
    db = session_factory()
    try:
        yield db
    finally:
        db.close()
