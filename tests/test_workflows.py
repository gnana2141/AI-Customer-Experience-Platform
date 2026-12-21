import asyncio
from concurrent.futures import ThreadPoolExecutor
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from agents.workflow import run
from backend.app import main
from backend.app.models import (
    Approval,
    AuditEvent,
    Conversation,
    Knowledge,
    Message,
    Order,
    RefundExecution,
)
from tests.conftest import chat, login


def test_order_answer_cited_and_metrics_actual(client, workspace):
    factory, credentials = workspace
    login(client, credentials, "customer")
    response = chat(client)
    assert response.status_code == 201
    data = response.json()
    assert data["status"] == "ai_resolved"
    assert "in transit" in data["messages"][-1]["body"]
    assert data["messages"][-1]["citations"][0]["id"] == "shipping-policy"
    assert "traces" not in data
    assert chat(client).json()["id"] == data["id"]
    assert chat(client, "different content").status_code == 409
    login(client, credentials, "supervisor")
    metrics = client.get("/api/metrics").json()
    assert metrics["total"] == 1 and metrics["ai_resolved"] == 1
    assert len(client.get(f"/api/conversations/{data['id']}").json()["traces"]) == 8
    with factory() as db:
        assert db.scalar(select(func.count()).select_from(Conversation)) == 1


def test_refund_requires_supervisor_and_is_idempotent(client, workspace):
    factory, credentials = workspace
    login(client, credentials, "customer")
    data = chat(client, "Refund order NX-1042").json()
    assert data["status"] == "pending_approval"
    login(client, credentials, "agent")
    approval = client.get("/api/approvals").json()[0]
    payload = {"decision": "approved", "reason": "Verified synthetic return eligibility."}
    url = f"/api/approvals/{approval['id']}/decision"
    assert client.post(url, json=payload).status_code == 403
    with factory() as db:
        assert db.get(Order, "NX-1042").status != "refunded"
    login(client, credentials, "supervisor")
    assert client.post(url, json=payload).json()["status"] == "approved"
    assert client.post(url, json=payload).status_code == 200
    assert client.post(url, json={**payload, "decision": "rejected"}).status_code == 409
    with factory() as db:
        assert db.get(Order, "NX-1042").status == "refunded"
        assert db.scalar(select(func.count()).select_from(RefundExecution)) == 1
        assert (
            db.scalar(
                select(func.count())
                .select_from(AuditEvent)
                .where(AuditEvent.action == "refund.approved")
            )
            == 1
        )


def test_rejection_no_execution_and_private_notes_hidden(client, workspace):
    factory, credentials = workspace
    login(client, credentials, "customer")
    cid = chat(client, "Please refund my order").json()["id"]
    login(client, credentials, "supervisor")
    detail = client.get(f"/api/conversations/{cid}").json()
    note = {"body": "Private supervisor note", "kind": "note", "request_key": "private-note-key"}
    assert client.post(f"/api/conversations/{cid}/reply", json=note).status_code == 200
    assert (
        client.post(
            f"/api/conversations/{cid}/reply",
            json={**note, "kind": "reply", "resolve": True, "request_key": "cannot-close-key"},
        ).status_code
        == 409
    )
    approval = detail["approval"]
    assert (
        client.post(
            f"/api/approvals/{approval['id']}/decision",
            json={"decision": "rejected", "reason": "Not eligible in this scenario."},
        ).status_code
        == 200
    )
    login(client, credentials, "customer")
    detail = client.get(f"/api/conversations/{cid}").json()
    assert all(m["role"] != "note" for m in detail["messages"])
    assert detail["status"] == "human_resolved"
    with factory() as db:
        assert db.scalar(select(func.count()).select_from(RefundExecution)) == 0


def test_missing_knowledge_handoff_and_followup_history(client, workspace):
    factory, credentials = workspace
    with factory.begin() as db:
        for k in db.scalars(select(Knowledge)):
            k.approved = False
    login(client, credentials, "customer")
    data = chat(client).json()
    assert data["status"] == "human_queue"
    assert data["messages"][-1]["citations"] == []
    response = client.post(
        f"/api/conversations/{data['id']}/messages",
        json={"message": "Please help", "request_key": "follow-up-key"},
    )
    assert len(response.json()["messages"]) == 3
    login(client, credentials, "agent")
    response = client.post(
        f"/api/conversations/{data['id']}/reply",
        json={
            "body": "I can help with this request.",
            "kind": "reply",
            "resolve": True,
            "request_key": "agent-reply-key",
        },
    )
    assert response.json()["status"] == "human_resolved"
    assert len(response.json()["messages"]) == 4


def test_customer_isolation_and_pii_masking(client, workspace):
    factory, credentials = workspace
    with factory.begin() as db:
        other = Conversation(
            customer_id="customer-jordan", request_key="other-customer-key", subject="Private"
        )
        db.add(other)
        db.flush()
        other_id = other.id
    login(client, credentials, "customer")
    assert client.get(f"/api/conversations/{other_id}").status_code == 404
    assert client.get("/api/customers").status_code == 403
    data = chat(client, "Where is order NX-1043? My email is private@example.com").json()
    assert data["status"] == "human_queue"
    assert "canvas backpack" not in str(data)
    assert "private@example.com" not in str(data)
    with factory() as db:
        assert "private@example.com" not in str([m.body for m in db.scalars(select(Message))])


def test_csrf_auth_expiry_and_demo_switch(client, workspace, monkeypatch):
    _, credentials = workspace
    assert client.get("/api/conversations").status_code == 401
    assert (
        client.post(
            "/api/auth/login",
            json=credentials["agent"],
            headers={"origin": "https://untrusted.example"},
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/auth/login", json=credentials["agent"], headers={"x-solvemeld-request": "0"}
        ).status_code
        == 403
    )
    monkeypatch.setenv("SOLVEMELD_DEMO_MODE", "false")
    assert client.post("/api/demo/customer").status_code == 404
    login(client, credentials, "agent")
    assert "HttpOnly" in str(client.cookies) or client.get("/api/auth/me").status_code == 200
    client.post("/api/auth/logout")
    assert client.get("/api/auth/me").status_code == 401


def test_parallel_refund_decisions_execute_once(client, workspace):
    factory, credentials = workspace
    login(client, credentials, "customer")
    chat(client, "Refund NX-1042")
    login(client, credentials, "supervisor")
    approval_id = client.get("/api/approvals").json()[0]["id"]
    cookies = dict(client.cookies)

    def decide(_):
        with TestClient(
            main.app, cookies=cookies, headers={"x-solvemeld-request": "1"}
        ) as parallel:
            return parallel.post(
                f"/api/approvals/{approval_id}/decision",
                json={"decision": "approved", "reason": "Verified for concurrent test."},
            ).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(decide, range(2)))
    assert all(code in {200, 409} for code in results)
    with factory() as db:
        assert db.scalar(select(func.count()).select_from(RefundExecution)) == 1


def test_two_requests_same_order_cannot_double_refund(client, workspace):
    factory, credentials = workspace
    login(client, credentials, "customer")
    chat(client, "Refund NX-1042", "first-refund-key")
    chat(client, "Refund NX-1042", "second-refund-key")
    login(client, credentials, "supervisor")
    approvals = client.get("/api/approvals").json()
    payload = {"decision": "approved", "reason": "Verified synthetic refund."}
    assert (
        client.post(f"/api/approvals/{approvals[0]['id']}/decision", json=payload).status_code
        == 200
    )
    assert (
        client.post(f"/api/approvals/{approvals[1]['id']}/decision", json=payload).status_code
        == 409
    )
    with factory() as db:
        assert db.get(Approval, approvals[1]["id"]).status == "pending"
        assert db.scalar(select(func.count()).select_from(RefundExecution)) == 1


def test_provider_timeout_and_unverified_response_escalate():
    class Slow:
        async def answer(self, order, source):
            await asyncio.sleep(1)
            return "unreachable"

    class Unsupported:
        async def answer(self, order, source):
            return "Your refund has already been paid."

    orders = [
        {"id": "NX-1042", "product": "Headphones", "status": "shipped", "delivery": "Tomorrow"}
    ]
    docs = [
        {
            "id": "policy",
            "title": "order tracking",
            "content": "Track your order.",
            "intent": "order_status",
            "version": 1,
        }
    ]
    for provider in [Slow(), Unsupported()]:
        result = asyncio.run(
            run("Where is my order?", orders, docs, provider=provider, timeout=0.005)
        )
        assert result.status == "human_queue"
        assert result.citations == []
        assert len(result.traces) == 8


def test_expired_session_and_login_throttle(client, workspace):
    from backend.app.models import LoginSession

    factory, credentials = workspace
    login(client, credentials, "agent")
    with factory.begin() as db:
        for session in db.scalars(select(LoginSession)):
            session.expires_at = 0
    assert client.get("/api/auth/me").status_code == 401
    for _ in range(14):
        assert (
            client.post(
                "/api/auth/login",
                json={"email": "unknown@demo.test", "password": "not-a-valid-password"},
            ).status_code
            == 401
        )
    assert client.post("/api/auth/login", json=credentials["agent"]).status_code == 429


def test_sensitive_text_masked_and_human_request_respected(client, workspace):
    factory, credentials = workspace
    login(client, credentials, "customer")
    response = chat(client, "My password is secret-demo-value. Where is my order?").json()
    assert response["status"] == "human_queue"
    assert "secret-demo-value" not in str(response)
    human = chat(
        client, "Please let me talk to a human about my order", "explicit-human-key"
    ).json()
    assert human["status"] == "human_queue"
    with factory() as db:
        assert all("secret-demo-value" not in m.body for m in db.scalars(select(Message)))


def test_ambiguous_order_and_empty_message(client, workspace):
    _, credentials = workspace
    login(client, credentials, "customer")
    assert chat(client, "   ").status_code == 422
    response = chat(client, "Where are NX-1042 and NX-1043?", "multiple-order-key").json()
    assert response["status"] == "human_queue"


def test_secure_cookies_and_separate_customer_session(client, workspace, monkeypatch):
    _, credentials = workspace
    login(client, credentials, "supervisor")
    assert client.post("/api/demo/customer").status_code == 200
    assert client.get("/api/auth/me").json()["role"] == "supervisor"
    assert (
        client.get("/api/auth/me", headers={"x-solvemeld-portal": "customer"}).json()["role"]
        == "customer"
    )
    monkeypatch.setenv("SOLVEMELD_SECURE_COOKIES", "true")
    response = client.post("/api/auth/login", json=credentials["supervisor"])
    cookie = response.headers["set-cookie"]
    assert "Secure" in cookie and "HttpOnly" in cookie and "SameSite=strict" in cookie
