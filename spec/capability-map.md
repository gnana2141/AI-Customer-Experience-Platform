# SolveMeld capability map

Status: approved by the user. Implementation authorized for the order-status and refund vertical slice.

## Product outcome

Build an original, functional AI customer-experience portfolio product. Demonstrate a customer request moving through knowledge retrieval, an explainable resolution decision, and either a grounded answer or a complete human handoff. Measure behavior from recorded events rather than invented dashboard statistics.

## Assumptions

- Initial audience: a hypothetical retail support team, its supervisors, and portfolio reviewers. Personas and improvement targets are hypotheses until validated.
- Initial deployment: a single organization. Multi-tenant SaaS and tenant isolation are deferred together.
- All customer records, orders, payments, and channel adapters are synthetic. The interface will identify simulated integrations.
- Local deterministic mode requires no paid AI credentials. It uses explicit intent rules, reproducible retrieval, and source-based answers, and must not be described as a live LLM.
- A provider interface allows a separately configured LLM and embedding provider. Provider credentials remain server-side.
- Administrator, supervisor, and support-agent access are distinct. Demo credentials are generated during setup, not committed as passwords.
- Development and local verification are authorized. Public deployment, paid services, and genuine customer communications are outside this implementation step.
- The complete requested product remains the roadmap; the first vertical slice is a verification checkpoint, not a claim that every module is complete.

## Capability boundaries

Dependencies point from each consumer to its prerequisites. Shared records belong to the foundation; feature modules interact through documented application services rather than circular imports.

| Stable module ID | Responsibility | Depends on |
|---|---|---|
| foundation | Application shell, design tokens, database migrations, synthetic fixtures, authentication, roles, event and audit storage | — |
| conversations | Customer chat, unified inbox, messages, ownership, notes, history, live updates, simulated channel adapters | foundation |
| knowledge | Approved document ingestion, versions, chunks, embeddings, retrieval, citations, retrieval evaluation | foundation |
| routing | Configurable rules, skill and availability matching, workload and priority assessment, recorded assignment explanation | conversations |
| workflows | Mock order and account services, sensitive-action approval state, idempotent execution, execution audit records | conversations |
| orchestration | Bounded eight-agent state machine, provider interface, contextual retrieval, safety checks, quality checks, resolution or escalation | knowledge, routing, workflows |
| agent-workspace | Human handoff, summaries, editable suggestions, approvals, supervisor actions, feedback, manual overrides | orchestration |
| customer-360 | Synthetic profiles, preferences, cases, resolutions, interaction history, sentiment history | conversations |
| intelligence | Event-derived operational metrics, metric definitions, filters, drilldowns, reproducible baseline-versus-agent evaluation | agent-workspace, customer-360 |
| release-readiness | Security and accessibility checks, CI, deployment configuration, screenshots, reproducible demo, architecture and product portfolio documentation | intelligence |

Build order: foundation → conversations + knowledge → routing + workflows → orchestration → agent-workspace + customer-360 → intelligence → release-readiness.

## First end-to-end checkpoint

Implement a narrow path through the modules before adding breadth:

1. Start the documented local stack and sign in to a generated synthetic account.
2. A synthetic customer asks for an order's status in the chat interface.
3. Persist the message and identify its intent in deterministic mode.
4. Retrieve approved knowledge and synthetic order context. Include a source reference in the response; abstain when supporting knowledge is insufficient.
5. Record the routing explanation, agent steps, response, and audit events.
6. A refund request enters a pending-approval state and transfers to the human queue with its conversation and context intact.
7. A supervisor approves or rejects the request. Approved execution changes only the mock order service, executes once even on replay, and records an audit event.
8. The inbox and operational counters reflect these actual events.

Verification must cover the happy path, missing knowledge, unauthorized approval, repeated approval/execution, provider timeout, and preserved handoff history. A failed test is not a completed capability.

## Proposed architecture

```mermaid
flowchart LR
    Customer[Customer chat] --> API[FastAPI application services]
    Staff[Next.js staff workspace] --> API
    API --> Auth[Session authentication and role checks]
    API --> Flow[Bounded orchestration state machine]
    Flow --> Retrieval[Approved knowledge retrieval]
    Flow --> Router[Explainable routing]
    Flow --> Approval[Human approval gate]
    Approval --> Mock[Idempotent mock business services]
    Retrieval --> DB[(PostgreSQL and pgvector)]
    API --> DB
    Flow --> Events[Audit events and safe execution traces]
    Events --> DB
    DB --> Metrics[Event-derived analytics]
    Metrics --> API
```

Proposed stack: Next.js, React, TypeScript, Tailwind CSS, accessible UI primitives, FastAPI, Pydantic, SQLAlchemy, Alembic, PostgreSQL/pgvector, and Docker Compose. Select compatible pinned versions during technical planning. Use a small explicit state machine unless LangGraph materially simplifies the bounded workflow. Redis is unnecessary for the initial single-instance demo.

## Expansion checkpoints

| Checkpoint | Additional scope | Evidence required |
|---|---|---|
| Foundation | Responsive shell, role-aware login, persisted inbox, customer chat | Authentication and conversation integration tests |
| AI capabilities | PDF/Markdown/text ingestion, metadata filters, knowledge versions, all eight agent responsibilities | Retrieval tests, citation and abstention tests, bounded-run tests |
| Operations | Additional mock workflows, routing editor, Customer 360, notes, summaries and overrides | Authorization, idempotency, and handoff tests |
| Intelligence | Analytics filters and definitions, labeled evaluation set, baseline comparison | Generated evaluation report and event-to-metric tests |
| Readiness | Light/dark themes, accessible interactions, deployment configs, screenshots, documentation | Build, lint, tests, browser checks and explicit remaining gaps |

## Product and engineering documentation

The repository will retain the supplied brief and add: vision/PRD, hypothetical personas and Jobs-to-be-Done, journey map, sourced competitive analysis, RICE assumptions, MVP scope and roadmap, user stories and acceptance criteria, instrumentation and KPI definitions, experiments, go-to-market plan, risk register, ADRs, and an evidence-based retrospective.

Architecture documentation will cover the component and API boundaries, ER diagram, ingestion/retrieval flow, conversation lifecycle, escalation, authorization, failure handling, and scaling trade-offs. The README will report verified setup instructions, generated demo-account instructions, actual evaluation results, screenshots, and known limitations.

## Boundaries

- No fabricated business results, integrations, AI usage, cost savings, or compliance certifications.
- No sensitive action may bypass server-side authorization and human approval.
- No real customer data, hardcoded credentials, or confidential prompt content in logs.
- No decorative controls presented as functioning features.
- No production-readiness claim without the corresponding validation evidence.
- Real external channel delivery, financial transactions, SSO, multi-tenancy, and production-scale guarantees remain future integrations.

## Review decision

Approve or amend the module boundaries, retail-support assumptions, and order-status/refund first checkpoint. After approval, write the module specifications and implementation plan, then proceed through the verified vertical slices.
