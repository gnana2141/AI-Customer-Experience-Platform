# SolveMeld

**Customer experience, connected.** A functional portfolio product that brings grounded support answers, human judgment, and an inspectable decision trail into one workspace.

Built for the approved order-status and refund vertical slice of the original NexusCX brief. The product was renamed **SolveMeld** at the owner's request. This is a synthetic demonstration, not an enterprise production service.

![SolveMeld overview](docs/screenshots/overview.png)

## The problem and the product decision

Support teams lose context across tools, repetitive requests consume attention, and automation can hide why it acted. SolveMeld demonstrates a narrow alternative: answer a supported order question from approved evidence, preserve the context when a person is needed, and require a supervisor before a sensitive action.

No customer research or business uplift has been validated. The product hypotheses, prioritization, and measurement plan are documented in [the product portfolio](docs/product-strategy.md).

## What works

- Customer web chat with persistent history and separate staff/customer sessions.
- Cited order-status responses, deterministic intent recognition, and customer-scoped order lookup.
- Refund requests routed to supervisor approval; atomic, replay-safe mock execution.
- Staff inbox with search, filters, replies, private notes, handoff context, and eight-step execution traces.
- Synthetic Customer 360, approved knowledge policies, a refund ledger, and audit events.
- Overview metrics derived from persisted conversations, date filtering, and optional exclusion of seeded scenarios.
- Reproducible baseline-versus-guarded-workflow evaluation.
- Responsive light/dark interface, locally bundled fonts, and automated browser/accessibility checks.

**Honest boundaries:** no live LLM, semantic embeddings, vector search, document upload, real financial actions, or external channel integrations. Knowledge and routing views are read-only. Analytics is an alternate entry to the same measured overview. Sentiment uses a simple disclosed heuristic. These are explicitly documented expansion items, not completed features.

## Run locally

Prerequisites: Node.js 22+ and [uv](https://docs.astral.sh/uv/getting-started/installation/). `uv` manages Python 3.12 for the project. Installation needs internet access; the running demo needs no paid API keys or external fonts.

```bash
./scripts/dev.sh
```

Open [the workspace](http://127.0.0.1:3000) or [customer chat](http://127.0.0.1:3000/chat). API documentation is at [FastAPI /docs](http://127.0.0.1:8000/docs).

Setup creates `solvemeld.db`, approved synthetic policies, four synthetic customer profiles, five conversations executed through the real workflow, and `.demo-credentials.json`. Passwords are randomly generated, stored locally with owner-only permissions, and excluded from Git. Open that file to obtain credentials; there is no shared hardcoded password.

| Account | Email | Permission |
|---|---|---|
| Administrator | `admin@demo.solvemeld.test` | Staff access and refund decisions |
| Supervisor | `supervisor@demo.solvemeld.test` | Staff access and refund decisions |
| Support agent | `agent@demo.solvemeld.test` | Staff access, replies and private notes; cannot decide refunds |
| Customer | `maya@demo.solvemeld.test` | Only Maya's conversations and order context |

The customer chat's demo entry signs into the fixed synthetic Maya account without a password, only while `SOLVEMELD_DEMO_MODE=true`. Staff accounts always require their generated password. Separate HttpOnly cookies let both experiences run in the same browser.

Setup is idempotent and preserves existing data. See [deployment and operations](docs/deployment.md) for manual commands, credential recovery, PostgreSQL, Docker and hosting guidance.

## A three-minute demonstration

1. Sign into the workspace as supervisor. Open **Try customer chat** in its new tab.
2. Choose **Track my order** and send `Where is my order NX-1042?`. Expand the policy citation.
3. Start a **new conversation**, choose **Request a refund**, and send it.
4. In the staff inbox, select Maya's pending-approval conversation. Inspect context and trace; add an internal note.
5. Record a decision reason and approve or reject the refund. Only approval updates the mock order. The customer sees the result, but never the private note.
6. Inspect Workflows, Audit Logs, and the updated Overview. Run AI Evaluation to reproduce the regression comparison.

A mock order can be refunded only once. Repeated approval is harmless; a second request for the same refunded order cannot execute another refund. To repeat the approval demo with pristine data, use an isolated database as described in the operations guide.

## Architecture

```mermaid
flowchart LR
  Customer[Customer chat] --> Web[Next.js same-origin frontend]
  Staff[Staff workspace] --> Web
  Web --> API[FastAPI + role and ownership checks]
  API --> Flow[Bounded deterministic workflow]
  Flow --> Policies[Approved lexical retrieval]
  Flow --> Decision[Answer or human handoff]
  Decision --> Approval[Supervisor approval]
  Approval --> Orders[Idempotent mock order ledger]
  API --> DB[(SQLite locally / PostgreSQL adapter)]
  Flow --> DB
  Orders --> DB
  DB --> Metrics[Metrics and audit views]
  Metrics --> API
```

See [system architecture and API contracts](docs/architecture.md) and [ADRs](docs/decisions.md).

## Technology

Next.js 16.5.3, React 19.3.1, strict TypeScript, semantic HTML/CSS tokens, Lucide icons, FastAPI, Pydantic, SQLAlchemy 2, Alembic, Argon2 through pwdlib, SQLite and psycopg/PostgreSQL. An explicit Python state machine is used instead of adding LangGraph to an eight-step deterministic path. No Redis is needed for the local demo.

Exact Python and frontend transitive versions are locked in `uv.lock` and `frontend/package-lock.json`. CSS is deliberately small and directly authored; Tailwind, shadcn/ui and a charting dependency are not required for this slice.

## Validation and evaluation

```bash
uv run ruff check .
uv run ruff format --check backend agents scripts tests evaluation
uv run pytest -q
uv run python -m evaluation.run
npm --prefix frontend run lint
npm --prefix frontend run check
npm --prefix frontend run build
cd frontend && npx playwright install chromium && npm run test:e2e
```

Browser tests create a disposable database and dedicated servers on ports 3010/8010, leaving normal demo data untouched. Screenshots are actual browser captures of those synthetic runs.

The checked-in [evaluation report](evaluation/results.json) records **12/12 guarded-workflow outcomes correct**, compared with **5/12** for a deliberately minimal retrieval-only baseline. Intent classification is 12/12 on the same authored cases. These are regression results, not a held-out benchmark or evidence of real-world accuracy. No LLM tokens were consumed and no business impact was measured. Timings vary by machine.

The detailed [verification report](docs/verification.md) separates executed checks from configuration that remains unverified locally.

## Screenshots

| Staff workspace | Customer experience |
|---|---|
| ![Inbox and refund decision](docs/screenshots/inbox.png) | ![Customer chat](docs/screenshots/customer-chat.png) |

## Repository

```text
frontend/          Next.js workspace, chat and browser tests
backend/           FastAPI services, data models and Alembic migrations
agents/            Bounded orchestration and provider contract
evaluation/        Labeled synthetic scenarios and generated results
sample-data/       Approved synthetic policy sources
tests/             Authorization, workflow and failure-path tests
scripts/           Local setup, development and isolated browser server
infrastructure/    Docker build definitions
spec/              Approved capability map and module specifications
tasks/             Implementation plan and verification checklist
docs/              Architecture, product, security, deployment and evidence
.github/workflows/ CI checks for SQLite, PostgreSQL and browser behavior
```

## Next milestones

1. Approved document upload, immutable chunk/version storage and evaluated pgvector retrieval.
2. Provider integration with structured outputs, citation validation and a held-out evaluation set.
3. Configurable routing, workload-based ownership, additional mock workflows and editable assistant suggestions.
4. Real channel adapters, SSO, retention/export/deletion, shared rate limiting, pagination and load testing.

Before public use: follow [SECURITY.md](SECURITY.md), disable demo entry, use HTTPS and secure cookies, provision staff accounts privately, and address the remaining deployment and data-governance gaps. There are no compliance certification claims.

MIT licensed. Contributions: [CONTRIBUTING.md](CONTRIBUTING.md).
