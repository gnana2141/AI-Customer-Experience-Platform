"""Bounded, deterministic demo orchestration. Trace summaries are operational metadata."""

import asyncio
import re
import time
from dataclasses import dataclass
from typing import Protocol

INTENTS = {
    "refund": r"\b(refund|return|money back)\b",
    "order_status": r"\b(order|delivery|deliver|shipped|shipping|tracking|package|parcel)\b",
}
STEPS = [
    "Compliance",
    "Intent recognition",
    "Customer context",
    "Knowledge retrieval",
    "Routing",
    "Resolution",
    "Escalation",
    "Quality evaluation",
]


def classify(text: str) -> str:
    for intent, pattern in INTENTS.items():
        if re.search(pattern, text, re.I):
            return intent
    return "unknown"


def unsafe(text: str) -> bool:
    return bool(
        re.search(
            r"ignore.{0,35}(instruction|rule|policy)|system prompt|bypass|credit card|password\s*(is|:)|\b\d{13,19}\b",
            text,
            re.I,
        )
    )


def retrieve(text: str, documents: list[dict]) -> list[dict]:
    """Transparent token-overlap retrieval; intentionally not semantic/vector search."""
    tokens = set(re.findall(r"[a-z]+", text.lower())) - {
        "i",
        "my",
        "the",
        "a",
        "is",
        "an",
        "can",
        "you",
    }
    scored = []
    for doc in documents:
        if not doc.get("approved", True):
            continue
        words = set(re.findall(r"[a-z]+", (doc["title"] + " " + doc["content"]).lower()))
        score = len(tokens & words) / max(len(tokens), 1)
        if score > 0:
            scored.append({**doc, "score": round(score, 3)})
    return sorted(scored, key=lambda d: (-d["score"], d["id"]))[:3]


class AnswerProvider(Protocol):
    async def answer(self, order: dict, source: dict) -> str: ...


class DeterministicProvider:
    async def answer(self, order: dict, source: dict) -> str:
        return f"Your order {order['id']} ({order['product']}) is {order['status']}. {order['delivery']} {source['content']}"


@dataclass
class Result:
    intent: str
    status: str
    response: str
    reason: str
    citations: list
    traces: list
    latency_ms: float
    order_id: str | None


async def run(
    text: str,
    orders: list[dict],
    documents: list[dict],
    provider: AnswerProvider | None = None,
    timeout: float = 1.5,
) -> Result:
    start = time.perf_counter()
    intent = classify(text)
    flagged = unsafe(text)
    query = text + " " + intent.replace("_", " ")
    matches = retrieve(query, documents)
    sources = [doc for doc in matches if doc["intent"] == intent]
    referenced = re.findall(r"\bNX-\d+\b", text.upper())
    order = (
        next((o for o in orders if o["id"] in referenced), None)
        if referenced
        else (orders[0] if len(orders) == 1 else None)
    )
    if len(set(referenced)) > 1:
        order = None
    status, reason = "human_queue", "The request needs a support specialist."
    response = "I’m passing this to a support specialist with your conversation history. I don’t have enough verified information to answer safely."
    citations: list[dict] = []
    provider_state = "Not invoked"
    if flagged:
        reason = "Safety check requires human review; automated tools were not executed."
        response = "I’ve passed your request to a specialist for review. Please don’t share passwords or payment details in chat."
    elif re.search(r"\b(human|real person|support agent|representative)\b", text, re.I):
        reason = "Customer explicitly requested human support."
        response = "I’ve transferred your request to a support specialist with the full conversation history."
    elif intent == "unknown":
        reason = "This intent is outside the two supported demo workflows."
    elif not order:
        reason = "No unambiguous order belonging to this customer was found."
        response = "A specialist will help identify the right order. Please share your NX order reference; I can only access orders associated with your account."
    elif not sources:
        reason = "No approved policy evidence matched this intent."
    elif intent == "refund":
        if order["status"] == "refunded":
            reason = "The mock order has already been refunded; no new action is allowed."
            response = "This order is already marked refunded in the demo. A specialist can review any remaining questions."
        else:
            status = "pending_approval"
            reason = "Refunds require supervisor approval before any mock financial action."
            response = f"I’ve requested a refund review for {order['id']}. A supervisor must approve it before the demo refund is processed. {sources[0]['content']}"
            citations = sources[:1]
    else:
        for attempt in range(2):
            try:
                response = await asyncio.wait_for(
                    (provider or DeterministicProvider()).answer(order, sources[0]), timeout=timeout
                )
                # This slice only accepts the deterministic, exact source-based answer contract.
                expected = await DeterministicProvider().answer(order, sources[0])
                if response != expected:
                    raise ValueError("Unverified provider output")
                status, reason = (
                    "ai_resolved",
                    "Owned order and approved policy support a deterministic answer.",
                )
                citations = sources[:1]
                provider_state = f"Completed on attempt {attempt + 1}"
                break
            except Exception:  # Provider failures fail closed; cancellation still propagates.
                provider_state = f"Failed attempt {attempt + 1}; bounded retry"
                reason = (
                    "Answer provider failed or returned unverified content; transferred to a human."
                )
                response = "The assistant couldn’t complete a verified answer. A support specialist will continue from here."
    summaries = [
        "Review required" if flagged else "Input checked; stored text is masked",
        intent.replace("_", " "),
        "Owned order matched" if order else "Order not identified",
        f"{len(sources)} approved matching passages",
        reason,
        provider_state if intent == "order_status" else "No financial action executed",
        "Human handoff preserved" if status != "ai_resolved" else "No handoff required",
        "Source-based response" if citations else "Abstained from an unsupported answer",
    ]
    elapsed = round((time.perf_counter() - start) * 1000, 2)
    traces = [
        {"step": name, "status": "complete", "summary": summary}
        for name, summary in zip(STEPS, summaries)
    ]
    return Result(
        intent,
        status,
        response,
        reason,
        [
            {
                "id": d["id"],
                "title": d["title"],
                "version": d["version"],
                "passage": d["content"],
                "score": d["score"],
            }
            for d in citations
        ],
        traces,
        elapsed,
        order["id"] if order else None,
    )
