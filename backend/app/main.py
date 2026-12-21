import os
import threading
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from typing import Literal

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from sqlalchemy.exc import IntegrityError
from pydantic import BaseModel, Field
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from backend.app.database import SessionLocal, engine
from backend.app.models import (
    Approval,
    AuditEvent,
    Conversation,
    Customer,
    LoginSession,
    Message,
    Order,
    User,
)
from backend.app.security import (
    DUMMY_HASH,
    create_session,
    mask_pii,
    passwords,
    require_role,
    token_hash,
)
from backend.app.services import (
    approval_dict,
    audit,
    conversation_dict,
    decide_refund,
    get_conversation,
    knowledge_dict,
    process_message,
)

COOKIE = "solvemeld_session"


def get_db(request: Request):
    with SessionLocal() as db:
        # Serialize SQLite writes; PostgreSQL relies on atomic conditional transitions.
        if engine.dialect.name == "sqlite" and request.method in {"POST", "PATCH", "DELETE"}:
            db.execute(text("BEGIN IMMEDIATE"))
        try:
            yield db
            db.commit()
        except Exception:
            db.rollback()
            raise


def current_user(request: Request, db: Session = Depends(get_db)) -> User:
    token = request.cookies.get(
        "solvemeld_customer_session"
        if request.headers.get("x-solvemeld-portal") == "customer"
        else COOKIE
    )
    session = db.get(LoginSession, token_hash(token)) if token else None
    if not session or session.expires_at < time.time():
        raise HTTPException(401, "Sign in to continue.")
    user = db.get(User, session.user_id)
    if not user:
        raise HTTPException(401, "Session no longer valid.")
    return user


def staff(user: User = Depends(current_user)):
    require_role(user, {"agent", "supervisor", "admin"})
    return user


@asynccontextmanager
async def lifespan(_app):
    # Schema is created by Alembic/setup, never by a request.
    yield


app = FastAPI(title="SolveMeld API", version="0.1.0", lifespan=lifespan)


@app.exception_handler(RequestValidationError)
async def validation_error(_request, _exception):
    return JSONResponse(
        {"detail": "Invalid request. Check required fields, lengths and allowed values."},
        status_code=422,
    )


@app.exception_handler(IntegrityError)
async def conflict_error(_request, _exception):
    return JSONResponse(
        {"detail": "This operation conflicts with an existing request. Refresh before retrying."},
        status_code=409,
    )


_buckets: dict[str, deque] = defaultdict(deque)
_rate_lock = threading.Lock()


@app.middleware("http")
async def boundaries(request: Request, call_next):
    if request.method in {"POST", "PATCH", "DELETE", "PUT"}:
        allowed = os.getenv(
            "SOLVEMELD_ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
        ).split(",")
        origin = request.headers.get("origin")
        if request.headers.get("x-solvemeld-request") != "1" or (origin and origin not in allowed):
            return JSONResponse(
                {"detail": "Request origin or CSRF header rejected."}, status_code=403
            )
        # No forwarding headers are trusted. Single-process demo limit, documented as such.
        key = (request.client.host if request.client else "local") + (
            ":login" if request.url.path.endswith("/login") else ":write"
        )
        now = time.monotonic()
        with _rate_lock:
            if len(_buckets) > 5000:
                for stale in [k for k, v in _buckets.items() if not v or v[-1] < now - 60]:
                    del _buckets[stale]
            bucket = _buckets[key]
            while bucket and bucket[0] < now - 60:
                bucket.popleft()
            if len(bucket) >= (15 if key.endswith(":login") else 100):
                return JSONResponse(
                    {"detail": "Too many requests. Try again in a minute."},
                    status_code=429,
                    headers={"Retry-After": "60"},
                )
            bucket.append(now)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Cache-Control"] = "no-store"
    response.headers["Referrer-Policy"] = "same-origin"
    return response


class LoginInput(BaseModel):
    email: str = Field(min_length=3, max_length=160)
    password: str = Field(min_length=1, max_length=256)


class ChatInput(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    request_key: str = Field(min_length=8, max_length=64)


class ReplyInput(BaseModel):
    body: str = Field(min_length=1, max_length=4000)
    kind: Literal["reply", "note"] = "reply"
    resolve: bool = False
    request_key: str = Field(min_length=8, max_length=64)


class DecisionInput(BaseModel):
    decision: Literal["approved", "rejected"]
    reason: str = Field(min_length=5, max_length=1000)


def user_dict(user: User):
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "customer_id": user.customer_id,
    }


def set_session(response: Response, db: Session, user: User):
    response.set_cookie(
        "solvemeld_customer_session" if user.role == "customer" else COOKIE,
        create_session(db, user),
        httponly=True,
        secure=os.getenv("SOLVEMELD_SECURE_COOKIES", "false") == "true",
        samesite="strict",
        max_age=28800,
        path="/",
    )


@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        return JSONResponse({"status": "unavailable"}, status_code=503)
    return {"status": "ok", "mode": "deterministic demo", "product": "SolveMeld"}


@app.post("/api/auth/login")
def login(body: LoginInput, response: Response, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email.lower().strip()))
    valid = passwords.verify(body.password, user.password_hash if user else DUMMY_HASH)
    if not user or not valid:
        raise HTTPException(401, "Email or password is incorrect.")
    set_session(response, db, user)
    audit(db, "session.created", user.name, "Authenticated session created.")
    return user_dict(user)


@app.get("/api/auth/me")
def me(user: User = Depends(current_user)):
    return user_dict(user)


@app.post("/api/auth/logout")
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    token = request.cookies.get(
        "solvemeld_customer_session"
        if request.headers.get("x-solvemeld-portal") == "customer"
        else COOKIE
    )
    session = db.get(LoginSession, token_hash(token)) if token else None
    if session:
        db.delete(session)
    response.delete_cookie(
        "solvemeld_customer_session"
        if request.headers.get("x-solvemeld-portal") == "customer"
        else COOKIE,
        path="/",
    )
    return {"ok": True}


@app.post("/api/demo/customer")
def demo_customer(response: Response, db: Session = Depends(get_db)):
    if os.getenv("SOLVEMELD_DEMO_MODE", "true") != "true":
        raise HTTPException(404, "Demo access disabled.")
    user = db.scalar(select(User).where(User.email == "maya@demo.solvemeld.test"))
    if not user:
        raise HTTPException(503, "Run demo setup first.")
    set_session(response, db, user)
    audit(db, "demo.customer_started", "demo visitor", "Synthetic Maya Chen session opened.")
    return user_dict(user)


@app.get("/api/conversations")
def conversations(
    status: str | None = None,
    q: str = "",
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    query = select(Conversation)
    if user.role == "customer":
        query = query.where(Conversation.customer_id == user.customer_id)
    if status:
        query = query.where(Conversation.status == status)
    rows = db.scalars(query.order_by(Conversation.updated_at.desc()).limit(200)).all()
    result = [conversation_dict(db, c, user.role != "customer") for c in rows]
    return [c for c in result if q.lower() in (c["subject"] + c["customer_name"] + c["id"]).lower()]


@app.post("/api/conversations", status_code=201)
def create_conversation(
    body: ChatInput, user: User = Depends(current_user), db: Session = Depends(get_db)
):
    require_role(user, {"customer"})
    if not body.message.strip():
        raise HTTPException(422, "Enter a message.")
    existing = db.scalar(
        select(Conversation).where(
            Conversation.customer_id == user.customer_id,
            Conversation.request_key == body.request_key,
        )
    )
    if existing:
        process_message(db, existing, body.message, body.request_key)
        return conversation_dict(db, existing, False, True)
    c = Conversation(
        customer_id=user.customer_id,
        request_key=body.request_key,
        subject=mask_pii(body.message)[:100],
    )
    db.add(c)
    db.flush()
    audit(
        db,
        "conversation.created",
        "customer",
        "Web chat opened with synthetic account context.",
        c.id,
    )
    process_message(db, c, body.message, body.request_key)
    return conversation_dict(db, c, False, True)


@app.get("/api/conversations/{conversation_id}")
def conversation(
    conversation_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)
):
    return conversation_dict(
        db, get_conversation(db, conversation_id, user), user.role != "customer", True
    )


@app.post("/api/conversations/{conversation_id}/messages")
def customer_message(
    conversation_id: str,
    body: ChatInput,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    require_role(user, {"customer"})
    if not body.message.strip():
        raise HTTPException(422, "Enter a message.")
    c = get_conversation(db, conversation_id, user)
    process_message(db, c, body.message, body.request_key)
    return conversation_dict(db, c, False, True)


@app.post("/api/conversations/{conversation_id}/reply")
def reply(
    conversation_id: str,
    body: ReplyInput,
    user: User = Depends(staff),
    db: Session = Depends(get_db),
):
    if not body.body.strip():
        raise HTTPException(422, "Enter a reply or note.")
    c = get_conversation(db, conversation_id, user)
    existing = db.scalar(
        select(Message).where(
            Message.conversation_id == c.id, Message.request_key == body.request_key
        )
    )
    if existing:
        if existing.body != mask_pii(body.body) or existing.role != (
            "note" if body.kind == "note" else "agent"
        ):
            raise HTTPException(409, "Idempotency key already used.")
        return conversation_dict(db, c, True, True)
    if body.resolve and c.status == "pending_approval":
        raise HTTPException(409, "Decide the pending refund before resolving this conversation.")
    db.add(
        Message(
            conversation_id=c.id,
            role="note" if body.kind == "note" else "agent",
            body=mask_pii(body.body),
            request_key=body.request_key,
        )
    )
    if body.kind == "reply":
        c.owner = user.name
        if body.resolve:
            c.status, c.resolved_at = "human_resolved", time.time()
        elif c.status != "pending_approval":
            c.status, c.resolved_at = "human_queue", None
    c.updated_at = time.time()
    audit(
        db,
        "agent.note_added" if body.kind == "note" else "agent.replied",
        user.name,
        "Private note saved." if body.kind == "note" else "Customer-visible response saved.",
        c.id,
    )
    db.flush()
    return conversation_dict(db, c, True, True)


@app.get("/api/approvals")
def approvals(_user: User = Depends(staff), db: Session = Depends(get_db)):
    return [
        approval_dict(a) for a in db.scalars(select(Approval).order_by(Approval.created_at.desc()))
    ]


@app.post("/api/approvals/{approval_id}/decision")
def decision(
    approval_id: str,
    body: DecisionInput,
    user: User = Depends(staff),
    db: Session = Depends(get_db),
):
    if len(body.reason.strip()) < 5:
        raise HTTPException(422, "Provide a meaningful decision reason.")
    return approval_dict(decide_refund(db, approval_id, user, body.decision, body.reason))


@app.get("/api/customers")
def customers(_user: User = Depends(staff), db: Session = Depends(get_db)):
    return [
        {
            "id": c.id,
            "name": c.name,
            "email": c.email,
            "segment": c.segment,
            "language": c.language,
            "orders": [
                {
                    "id": o.id,
                    "product": o.product,
                    "status": o.status,
                    "amount_cents": o.amount_cents,
                }
                for o in db.scalars(select(Order).where(Order.customer_id == c.id))
            ],
            "conversations": [
                conversation_dict(db, v)
                for v in db.scalars(select(Conversation).where(Conversation.customer_id == c.id))
            ],
        }
        for c in db.scalars(select(Customer).order_by(Customer.name))
    ]


@app.get("/api/knowledge")
def knowledge(_user: User = Depends(staff), db: Session = Depends(get_db)):
    from backend.app.models import Knowledge

    return [knowledge_dict(k) for k in db.scalars(select(Knowledge))]


@app.get("/api/audit")
def audit_events(_user: User = Depends(staff), db: Session = Depends(get_db)):
    return [
        {
            "id": e.id,
            "action": e.action,
            "actor": e.actor,
            "detail": e.detail,
            "conversation_id": e.conversation_id,
            "created_at": e.created_at,
        }
        for e in db.scalars(select(AuditEvent).order_by(AuditEvent.created_at.desc()).limit(200))
    ]


@app.get("/api/metrics")
def metrics(
    days: int = 7,
    include_seeded: bool = True,
    _user: User = Depends(staff),
    db: Session = Depends(get_db),
):
    if days not in {1, 7, 30, 90}:
        raise HTTPException(422, "Choose 1, 7, 30 or 90 days.")
    cutoff = time.time() - days * 86400
    rows = db.scalars(select(Conversation).where(Conversation.created_at >= cutoff)).all()
    rows = [c for c in rows if include_seeded or not c.seeded]
    ai = sum(c.status == "ai_resolved" for c in rows)
    human = sum(c.status == "human_resolved" for c in rows)
    latencies = [c.latency_ms for c in rows if c.latency_ms is not None]
    history = []
    for offset in reversed(range(min(days, 14))):
        day = time.strftime("%Y-%m-%d", time.gmtime(time.time() - offset * 86400))
        history.append(
            {
                "date": day,
                "count": sum(
                    time.strftime("%Y-%m-%d", time.gmtime(c.created_at)) == day for c in rows
                ),
            }
        )
    return {
        "total": len(rows),
        "ai_resolved": ai,
        "human_resolved": human,
        "human_queue": sum(c.status == "human_queue" for c in rows),
        "pending_approval": sum(c.status == "pending_approval" for c in rows),
        "resolution_rate": round((ai + human) / len(rows) * 100, 1) if rows else None,
        "average_response_ms": round(sum(latencies) / len(latencies), 2) if latencies else None,
        "seeded": sum(c.seeded for c in rows),
        "series": history,
        "token_usage": 0,
        "estimated_model_cost": 0,
        "mode": "deterministic",
        "definitions": {
            "total": "Conversations created in the selected UTC window.",
            "resolution_rate": "Currently AI- or human-resolved conversations divided by conversations created in the window.",
            "average_response_ms": "Mean duration of the last deterministic orchestration run per conversation; excludes network and human wait time.",
        },
    }


@app.get("/api/evaluation")
def evaluation(_user: User = Depends(staff)):
    from evaluation.run import evaluate

    return evaluate()
