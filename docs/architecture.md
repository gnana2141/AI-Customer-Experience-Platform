# SolveMeld architecture — implemented vertical slice

## Component boundaries

Next.js serves the staff interface and customer chat. A same-origin `/api/*` rewrite forwards requests to FastAPI, keeping session cookies on the frontend's origin. FastAPI validates typed inputs, resolves sessions, checks roles and customer ownership, invokes domain services, and commits a database transaction. The UI polls conversations every 3–5 seconds; this slice does not claim WebSockets/SSE.

`agents/workflow.py` is an explicit bounded state machine with a provider protocol. It performs compliance screening, intent recognition, customer context, approved retrieval, routing, resolution, escalation and quality checks. Its trace entries describe executed operations and decision outcomes; they are not hidden reasoning or private prompts.

## Data model

```mermaid
erDiagram
  CUSTOMER ||--o{ USER : identifies
  CUSTOMER ||--o{ ORDER : owns
  CUSTOMER ||--o{ CONVERSATION : opens
  USER ||--o{ SESSION : authenticates
  CONVERSATION ||--o{ MESSAGE : contains
  CONVERSATION ||--o| APPROVAL : requests
  CONVERSATION ||--o{ AUDIT_EVENT : records
  ORDER ||--o{ APPROVAL : reviewed_for
  APPROVAL ||--o| REFUND_EXECUTION : permits
  ORDER ||--o| REFUND_EXECUTION : refunded_once
  USER ||--o{ APPROVAL : decides
  KNOWLEDGE {
    string id PK
    string title
    string intent
    string content
    int version
    boolean approved
  }
```

Orders store integer USD cents. Messages carry source snapshots (ID, title, version, passage, lexical score); this preserves the cited text even if a policy changes later. Conversations store current workflow state and the latest run trace. Audit events retain important transitions. Trace history across multiple AI runs, tamper-evident audit storage and retention policies are future work.

Database constraints prevent duplicate conversation request keys, message request keys, conversation approvals and refund executions per order. The immutable initial Alembic migration captures this schema. SQLite is the default; SQLAlchemy and psycopg provide the PostgreSQL adapter.

## Conversation lifecycle

```mermaid
stateDiagram-v2
  [*] --> open: authenticated customer message
  open --> ai_resolved: owned order + approved policy
  open --> pending_approval: supported refund request
  open --> human_queue: uncertainty, safety flag, explicit human request or failure
  ai_resolved --> open: customer asks another automated question
  pending_approval --> human_resolved: supervisor approves or rejects
  human_queue --> human_resolved: staff reply and resolve
  human_resolved --> human_queue: customer follow-up
  human_queue --> human_queue: staff note or customer follow-up
```

Once a human owns a conversation, customer follow-ups stay with the team. Internal notes are excluded from customer responses by the server. Human-visible summaries, ownership, routing reasons, traces and order lists are not exposed by customer conversation endpoints.

## Retrieval and resolution

Implemented pipeline: approved JSON policy → database record → lexical token overlap → intent-matched evidence → exact deterministic answer → stored source snapshot. The classified intent enriches the retrieval query so a request such as “money back” can retrieve the refund policy. Unapproved documents cannot become sources. A missing or ambiguous owned order, unknown intent, or missing matching policy leads to abstention.

This is an evidence-based deterministic demonstration, **not a vector RAG implementation**. The next ingestion pipeline is planned as uploaded PDF/Markdown/text → validated extraction → immutable document version → chunks → embeddings → tenant-scoped pgvector retrieval → evaluated source selection. None of those upload/vector stages is represented as implemented.

The provider protocol uses asynchronous answers with a 1.5-second deadline and at most two attempts. Exceptions or output that differs from the allowed deterministic contract lead to handoff. Adding a generative provider requires replacing that exact-match contract with a separately specified structured-output and citation validation design.

## Refund transaction

```mermaid
sequenceDiagram
  participant C as Customer
  participant A as API
  participant D as Database
  participant S as Supervisor
  C->>A: Refund request + idempotency key
  A->>D: Save message, pending approval and audit
  A-->>C: Review requested; no action executed
  S->>A: Approve + reason + authenticated session
  A->>A: Check supervisor/admin role
  A->>D: Conditional pending → approved update
  A->>D: Conditional not-refunded → refunded update
  A->>D: Unique execution + customer reply + audit
  A->>D: Commit atomically
  A-->>S: Decision recorded
  C->>A: Poll conversation
  A-->>C: Customer-safe result
```

SQLite write transactions use `BEGIN IMMEDIATE`; PostgreSQL uses atomic conditional updates and unique constraints. A replay of the same decision returns the recorded result without another effect. A conflicting decision returns 409. If another request already refunded the order, the transaction rolls back, leaving the second approval pending for rejection/review. No payment-provider API exists.

## API contract

Interactive schemas are available at `/docs` on the backend and `/openapi.json`. All modifying API requests require `X-SolveMeld-Request: 1`; browser origins must match the configured allowlist. The customer UI additionally sends `X-SolveMeld-Portal: customer` to select its separate cookie. That header selects a session; it does not grant permissions.

| Endpoint | Permission | Behavior |
|---|---|---|
| `POST /api/auth/login` | Public, rate limited | Validates generated credentials and creates session |
| `GET /api/auth/me` | Authenticated | Safe identity fields |
| `POST /api/auth/logout` | Session if present | Revokes the selected session |
| `POST /api/demo/customer` | Demo flag only | Fixed synthetic customer, never staff |
| `GET /api/conversations` | Staff or customer | Customer-scoped list, search/status filters, maximum 200 |
| `POST /api/conversations` | Customer | Request-key-protected conversation and workflow |
| `GET /api/conversations/{id}` | Staff or owning customer | Role-filtered detail |
| `POST /api/conversations/{id}/messages` | Owning customer | Follow-up with request key |
| `POST /api/conversations/{id}/reply` | Staff | Reply/private note; optional resolution |
| `GET /api/approvals` | Staff | Refund ledger |
| `POST /api/approvals/{id}/decision` | Supervisor/admin | Atomic decision and optional mock execution |
| `GET /api/customers`, `/api/knowledge`, `/api/audit` | Staff | Context, approved policies, latest 200 events |
| `GET /api/metrics` | Staff | Windowed metrics, optional seeded exclusion |
| `GET /api/evaluation` | Staff | Re-runs the small synthetic regression suite |

Validation uses bounded Pydantic fields and literal action enums. Responses use explicit field allowlists. Invalid inputs return generic 422 errors without echoing sensitive input. Authorization uses 401/403; inaccessible conversation IDs return 404. Concurrent constraint conflicts return generic 409. Frontend controls retain drafts and show errors on failed writes.

## Scale and failure boundaries

This is a single-process demo. The in-memory request limiter is not a distributed limit. Lists are capped rather than paginated; customer summaries use straightforward per-customer queries; evaluation runs synchronously; polling increases request load. For a production pilot, add pagination, indexed access paths based on measured workload, shared throttling, durable background jobs for ingestion, external service idempotency reconciliation, and structured telemetry. Do not simply increase worker count and assume the same controls hold.

The health endpoint checks database connectivity. It does not verify migrations, provider readiness or every business dependency. PostgreSQL and Docker configurations require their own execution evidence before being called deployed or verified.
