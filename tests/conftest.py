import os
import uuid
import pytest
from sqlalchemy.schema import CreateSchema, DropSchema
from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker
from backend.app import main
from backend.app.database import make_engine
from backend.app.models import Base
from scripts.setup_demo import seed


@pytest.fixture
def workspace(tmp_path, monkeypatch):
    postgres = os.getenv("TEST_DATABASE_URL")
    schema = "test_" + uuid.uuid4().hex
    engine = make_engine(postgres or f"sqlite:///{tmp_path / 'test.db'}")
    if postgres:
        with engine.begin() as connection:
            connection.execute(CreateSchema(schema))
        engine = engine.execution_options(schema_translate_map={None: schema})
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)
    with factory.begin() as db:
        credentials = seed(db, seed_conversations=False)
    monkeypatch.setattr(main, "engine", engine)
    monkeypatch.setattr(main, "SessionLocal", factory)
    monkeypatch.setenv("SOLVEMELD_DEMO_MODE", "true")
    main._buckets.clear()
    yield factory, credentials
    if postgres:
        with engine.begin() as connection:
            connection.execute(DropSchema(schema, cascade=True))
    engine.dispose()


@pytest.fixture
def client(workspace):
    with TestClient(main.app, headers={"x-solvemeld-request": "1"}) as c:
        yield c


def login(client, credentials, role):
    if role == "customer":
        client.headers["x-solvemeld-portal"] = "customer"
    else:
        client.headers.pop("x-solvemeld-portal", None)
    assert client.post("/api/auth/login", json=credentials[role]).status_code == 200


def chat(client, message="Where is order NX-1042?", key="test-request-001"):
    return client.post("/api/conversations", json={"message": message, "request_key": key})
