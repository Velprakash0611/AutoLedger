from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.config import get_config, get_public_config
from app.database import get_engine
from app.routers import challans, fuel, services, vehicles

cfg = get_config()
app_cfg = cfg.get("app", {})
server_cfg = cfg.get("server", {})
is_prod = str(app_cfg.get("environment", "development")).lower() == "production"

app = FastAPI(
    title=f"{app_cfg.get('name', 'AutoLedger')} API",
    version=str(app_cfg.get("version", "1.0.0")),
    description="REST API for Vehicle Expense Tracker connected to Neon PostgreSQL.",
    docs_url=None if is_prod else "/docs",
    redoc_url=None if is_prod else "/redoc",
    openapi_url=None if is_prod else "/openapi.json",
)

configured_origins = [
    origin for origin in server_cfg.get("cors_origins", ["http://localhost:5173"])
    if not (is_prod and origin.strip() == "*")
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=configured_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.get("/api/health", tags=["System"])
def health_check():
    db_status = "ok"
    db_error = None
    try:
        engine = get_engine()
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception as exc:
        db_status = "error"
        db_error = "Database connection failed." if is_prod else str(exc)

    return {
        "status": "ok" if db_status == "ok" else "degraded",
        "version": str(app_cfg.get("version", "1.0.0")),
        "database": db_status,
        "detail": db_error,
    }


@app.get("/api/config", tags=["System"])
def public_config():
    return get_public_config()


app.include_router(vehicles.router)
app.include_router(fuel.router)
app.include_router(services.router)
app.include_router(challans.router)
