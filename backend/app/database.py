import os
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import NullPool


def make_engine(url: str):
    url = (
        url.replace("postgres://", "postgresql+psycopg://", 1)
        if url.startswith("postgres://")
        else url
    )
    url = (
        url.replace("postgresql://", "postgresql+psycopg://", 1)
        if url.startswith("postgresql://")
        else url
    )
    engine = create_engine(
        url,
        connect_args={"check_same_thread": False, "timeout": 20}
        if url.startswith("sqlite")
        else {"prepare_threshold": None, "connect_timeout": 8},
        pool_pre_ping=True,
        **({"poolclass": NullPool} if url.startswith("postgresql") else {}),
    )
    if url.startswith("sqlite"):

        @event.listens_for(engine, "connect")
        def sqlite_config(connection, _):
            connection.execute("PRAGMA foreign_keys=ON")
            connection.execute("PRAGMA journal_mode=WAL")

    return engine


engine = make_engine(os.getenv("DATABASE_URL", "sqlite:///./solvemeld.db"))
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)
