"""Initialize all database tables in Neon PostgreSQL."""
from app.database import Base, get_engine
import app.models  # noqa: F401  (register all ORM models)


def init_db() -> None:
    engine = get_engine()
    Base.metadata.create_all(bind=engine)
    print("Database tables initialized successfully.")


if __name__ == "__main__":
    init_db()
