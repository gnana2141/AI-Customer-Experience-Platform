# intelligence — V1 vertical slice

Approved scope: [capability map](capability-map.md). The user authorized implementation on 2026-12-19.

## Objective and boundaries
Derive conversation counts, current resolution rate, pending approvals and response timing from persisted records. Compare a retrieval-only baseline with guarded orchestration on labeled synthetic scenarios. No fabricated impact metrics.

## Contract
Use typed FastAPI request/response validation and SQLAlchemy persistence; keep UI in Next.js and domain decisions in Python application services. Never trust client-supplied roles or order ownership. Audit state-changing decisions without secrets or raw sensitive content.

## Verification
Run `uv run pytest tests -q` for backend behavior, `uv run ruff check .` for Python lint, and `npm --prefix frontend run check` and `npm --prefix frontend run build` for the frontend. Browser tests exercise the customer-to-supervisor workflow.

## Code conventions
Python uses snake_case functions and typed Pydantic boundaries; TypeScript uses strict types and named React components. Example: `require_role(user, {"supervisor", "admin"})` runs before an approval transition.

## Success criteria
The objective is demonstrated by automated tests and/or recorded browser checks. Unimplemented expansion features remain explicitly deferred. Always validate inputs and run focused checks. Ask before paid services or public deployment. Never commit credentials or claim unmeasured results.
