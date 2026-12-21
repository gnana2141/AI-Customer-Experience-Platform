import hashlib
import re
import secrets
import time
from pwdlib import PasswordHash
from fastapi import HTTPException
from sqlalchemy.orm import Session
from backend.app.models import LoginSession, User

passwords = PasswordHash.recommended()
DUMMY_HASH = passwords.hash(secrets.token_urlsafe(32))


def mask_pii(text: str) -> str:
    text = re.sub(r"(?i)(password\s*(?:is|:)\s*)\S+", "[password masked]", text)
    text = re.sub(r"\b\d{3}-\d{2}-\d{4}\b", "[identifier masked]", text)
    text = re.sub(r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}", "[email masked]", text)
    text = re.sub(r"\b(?:\d[ -]?){13,19}\b", "[number masked]", text)
    return re.sub(r"\b\d{3}[- .]\d{3}[- .]\d{4}\b", "[phone masked]", text)


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def create_session(db: Session, user: User) -> str:
    token = secrets.token_urlsafe(32)
    db.add(
        LoginSession(token_hash=token_hash(token), user_id=user.id, expires_at=time.time() + 28800)
    )
    return token


def require_role(user: User, roles: set[str]):
    if user.role not in roles:
        raise HTTPException(403, "Your role does not permit this action.")
