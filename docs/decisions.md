# Architectural decisions

## ADR-001 — A narrow executable slice before breadth

Accepted. Prioritize customer chat → cited order response or refund approval → human outcome → audit/metrics. This proves the highest-risk boundary (automation versus authorized financial action) early. Costs: many original channels and workflows remain planned. Revisit after the first workflow is demonstrated and independent users can complete it.

## ADR-002 — Deterministic first, provider boundary explicit

Accepted. Use rules, approved lexical retrieval and an exact response contract. This removes paid credentials and variable model behavior from the portfolio demonstration while making limitations inspectable. The 12-case report is a regression aid, not proof of an autonomous AI product. LangGraph is deferred because a bounded eight-step path does not yet justify framework state/checkpoint complexity. Revisit for asynchronous branching, durable agent state or a measured live provider.

## ADR-003 — SQLite locally, PostgreSQL deployment adapter

Accepted. SQLite makes the local experience quick; SQLAlchemy, psycopg and Alembic preserve a PostgreSQL path. Write serialization is SQLite-specific; PostgreSQL uses conditional updates and uniqueness constraints. Cross-database CI is configured. pgvector is deferred until the ingestion/retrieval slice, avoiding a dormant dependency that would falsely imply implemented semantic search.

## ADR-004 — Explicit sessions rather than a homegrown token protocol

Accepted. Generate opaque session tokens using the standard library, store only their SHA-256 digests, expire them after eight hours, and use HttpOnly SameSite cookies. Argon2 is supplied by pwdlib. A distinct customer cookie permits a customer demonstration alongside a staff session. No custom cryptographic primitive is implemented. SSO/MFA, account lifecycle and session inventory remain future work.

## ADR-005 — Human authorization and transactional idempotency

Accepted. Customer/assistant code can request a refund; only supervisor/admin sessions can decide. Record the decision, mock order change, unique execution and customer message within one transaction. Unique order execution protects against separate duplicate approval requests. External payments would require an outbox, provider idempotency keys and reconciliation; the current transaction cannot guarantee atomicity across a real external payment API.

## ADR-006 — Direct CSS and semantic components

Accepted. Use a small semantic design-token system, locally bundled fonts and Lucide icons. Avoid introducing an entire component framework for a small set of native forms, lists and disclosure elements. A chart built from actual counts uses HTML bars and an accessible text description. Costs: the team owns component consistency; introduce a larger design-system library only when reusable interaction complexity warrants it.

## ADR-007 — Polling over realtime infrastructure

Accepted. Poll every 3–5 seconds for the small demo. This keeps authentication and reconnect behavior simple and avoids an unneeded Redis/event-bus deployment. It is near-live polling, not a realtime transport guarantee. Revisit when measured concurrency or notification requirements justify SSE.

## ADR-008 — Product name

Accepted at the owner's request: SolveMeld is the product name. The original brief retains NexusCX as historical input; the existing GitHub repository name is unchanged.
