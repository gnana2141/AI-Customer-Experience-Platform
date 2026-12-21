import asyncio
import time
from fastapi import HTTPException
from sqlalchemy import select, update
from sqlalchemy.orm import Session
from agents.workflow import run
from backend.app.models import (
    Approval,
    AuditEvent,
    Conversation,
    Customer,
    Knowledge,
    Message,
    Order,
    RefundExecution,
    User,
)
from backend.app.security import mask_pii, require_role


def audit(db: Session, action: str, actor: str, detail: str, conversation_id: str | None = None):
    db.add(AuditEvent(action=action, actor=actor, detail=detail, conversation_id=conversation_id))


def order_dict(order: Order):
    return {
        "id": order.id,
        "product": order.product,
        "status": order.status,
        "delivery": order.delivery,
        "amount_cents": order.amount_cents,
        "customer_id": order.customer_id,
    }


def knowledge_dict(doc: Knowledge):
    return {
        "id": doc.id,
        "title": doc.title,
        "content": doc.content,
        "intent": doc.intent,
        "version": doc.version,
        "approved": doc.approved,
    }


def get_conversation(db: Session, conversation_id: str, user: User):
    conversation = db.get(Conversation, conversation_id)
    if not conversation or (
        user.role == "customer" and conversation.customer_id != user.customer_id
    ):
        raise HTTPException(404, "Conversation not found.")
    return conversation


def process_message(db: Session, conversation: Conversation, text: str, key: str):
    previous = db.scalar(
        select(Message).where(
            Message.conversation_id == conversation.id, Message.request_key == key
        )
    )
    if previous:
        if previous.body != mask_pii(text):
            raise HTTPException(409, "Idempotency key already used for different content.")
        return
    db.add(
        Message(
            conversation_id=conversation.id, role="customer", body=mask_pii(text), request_key=key
        )
    )
    orders = [
        order_dict(o)
        for o in db.scalars(select(Order).where(Order.customer_id == conversation.customer_id))
    ]
    docs = [knowledge_dict(d) for d in db.scalars(select(Knowledge))]
    existing_approval = db.scalar(
        select(Approval).where(Approval.conversation_id == conversation.id)
    )
    if conversation.owner != "SolveMeld assistant" or existing_approval:
        conversation.updated_at = time.time()
        if conversation.status in {"ai_resolved", "human_resolved"}:
            conversation.status = "human_queue"
            conversation.resolved_at = None
        audit(
            db,
            "customer.followup",
            "customer",
            "Follow-up preserved for assigned human team.",
            conversation.id,
        )
        return
    result = asyncio.run(run(text, orders, docs))
    conversation.intent = result.intent
    conversation.status = result.status
    conversation.routing_reason = result.reason
    conversation.traces = result.traces
    conversation.latency_ms = result.latency_ms
    conversation.updated_at = time.time()
    conversation.resolved_at = time.time() if result.status == "ai_resolved" else None
    negative = any(
        w in text.lower() for w in ("angry", "frustrated", "terrible", "unhappy", "urgent")
    )
    conversation.sentiment = "negative" if negative else "neutral"
    conversation.priority = "high" if negative or result.intent == "refund" else "normal"
    conversation.owner = (
        "SolveMeld assistant" if result.status == "ai_resolved" else "Support queue"
    )
    conversation.summary = f"{result.intent.replace('_', ' ').title()} request. {result.reason}"
    db.add(
        Message(
            conversation_id=conversation.id,
            role="assistant",
            body=result.response,
            citations=result.citations,
        )
    )
    if result.status == "pending_approval":
        order = db.get(Order, result.order_id)
        db.add(
            Approval(
                conversation_id=conversation.id, order_id=order.id, amount_cents=order.amount_cents
            )
        )
        audit(
            db,
            "refund.requested",
            "assistant",
            "Supervisor approval required; no refund executed.",
            conversation.id,
        )
    audit(db, "conversation.routed", "assistant", result.reason, conversation.id)
    audit(
        db,
        "assistant.responded",
        "assistant",
        f"Intent={result.intent}; outcome={result.status}; sources={len(result.citations)}.",
        conversation.id,
    )
    db.flush()


def approval_dict(approval: Approval):
    return {
        "id": approval.id,
        "conversation_id": approval.conversation_id,
        "order_id": approval.order_id,
        "amount_cents": approval.amount_cents,
        "status": approval.status,
        "reason": approval.reason,
        "decided_at": approval.decided_at,
    }


def conversation_dict(db: Session, c: Conversation, private: bool = True, detail: bool = False):
    customer = db.get(Customer, c.customer_id)
    result = {
        "id": c.id,
        "subject": c.subject,
        "customer_id": c.customer_id,
        "customer_name": customer.name,
        "segment": customer.segment,
        "channel": c.channel,
        "status": c.status,
        "intent": c.intent,
        "priority": c.priority,
        "sentiment": c.sentiment,
        "created_at": c.created_at,
        "updated_at": c.updated_at,
        "seeded": c.seeded,
    }
    if private:
        result.update(
            owner=c.owner,
            routing_reason=c.routing_reason,
            summary=c.summary,
            latency_ms=c.latency_ms,
        )
    if detail:
        messages = db.scalars(
            select(Message)
            .where(Message.conversation_id == c.id)
            .order_by(Message.created_at, Message.id)
        )
        result["messages"] = [
            {
                "id": m.id,
                "role": m.role,
                "body": m.body,
                "citations": m.citations,
                "created_at": m.created_at,
            }
            for m in messages
            if private or m.role != "note"
        ]
        approval = db.scalar(select(Approval).where(Approval.conversation_id == c.id))
        result["approval"] = approval_dict(approval) if approval and private else None
        if private:
            result["traces"] = c.traces
            result["orders"] = [
                order_dict(o)
                for o in db.scalars(select(Order).where(Order.customer_id == c.customer_id))
            ]
    return result


def decide_refund(db: Session, approval_id: str, user: User, decision: str, reason: str):
    require_role(user, {"supervisor", "admin"})
    approval = db.get(Approval, approval_id)
    if not approval:
        raise HTTPException(404, "Approval not found.")
    if approval.status != "pending":
        if approval.status != decision:
            raise HTTPException(409, "This request already has a different decision.")
        return approval
    claimed = db.execute(
        update(Approval)
        .where(Approval.id == approval_id, Approval.status == "pending")
        .values(
            status=decision, decided_by=user.id, decided_at=time.time(), reason=mask_pii(reason)
        )
    )
    if claimed.rowcount != 1:
        raise HTTPException(409, "Another reviewer has already decided this request.")
    if decision == "approved":
        changed = db.execute(
            update(Order)
            .where(Order.id == approval.order_id, Order.status != "refunded")
            .values(status="refunded", delivery="Mock refund recorded; no real payment was issued.")
        )
        if changed.rowcount != 1:
            raise HTTPException(
                409, "This order was already refunded. No duplicate refund was issued."
            )
        db.add(
            RefundExecution(
                order_id=approval.order_id,
                approval_id=approval.id,
                amount_cents=approval.amount_cents,
            )
        )
    c = db.get(Conversation, approval.conversation_id)
    c.status, c.owner, c.resolved_at, c.updated_at = (
        "human_resolved",
        user.name,
        time.time(),
        time.time(),
    )
    body = (
        f"Your refund request for {approval.order_id} was {decision}. "
        + (
            "The refund was recorded in the mock order service; no real money moved. "
            if decision == "approved"
            else "No refund was executed. "
        )
        + mask_pii(reason)
    )
    db.add(Message(conversation_id=c.id, role="agent", body=body))
    audit(
        db,
        f"refund.{decision}",
        user.name,
        f"Order {approval.order_id}; decision and mock execution recorded atomically.",
        c.id,
    )
    db.flush()
    db.refresh(approval)
    return approval
