"""Disposable browser-test workspace. Never alters the normal demo database."""

import json
import os
import tempfile
from pathlib import Path


def main():
    with tempfile.TemporaryDirectory(prefix="solvemeld-e2e-") as directory:
        os.environ["DATABASE_URL"] = f"sqlite:///{directory}/browser.db"
        os.environ["SOLVEMELD_ALLOWED_ORIGINS"] = "http://127.0.0.1:3010"
        from alembic import command
        from alembic.config import Config

        command.upgrade(Config("alembic.ini"), "head")
        from backend.app.database import SessionLocal
        from scripts.setup_demo import seed

        with SessionLocal.begin() as db:
            credentials = seed(db)
        path = Path("frontend/.e2e-credentials.json")
        fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w") as f:
            json.dump(credentials, f)
        import uvicorn

        uvicorn.run("backend.app.main:app", host="127.0.0.1", port=8010)


if __name__ == "__main__":
    main()
