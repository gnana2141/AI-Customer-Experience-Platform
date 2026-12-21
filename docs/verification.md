# Verification report

Status: local verification complete.

## Scope

The approved order-status/refund slice is implemented. The full original enterprise platform is not represented as complete. Test data is synthetic; browser tests create a separate database and never alter the normal demo database.

## Executed evidence

- Backend: 13 behavior tests passed on SQLite, covering cited response, request replay, supervisor gate, rejection, private-note exclusion, missing knowledge, human handoff, customer isolation, sensitive-text masking, CSRF/origin checks, session expiry, login throttling, concurrent approvals, duplicate order requests, provider timeout/unverified output and separate customer sessions.
- Python lint passed. Python formatting is standardized with Ruff.
- Frontend ESLint, strict TypeScript and the final Next.js production build passed. All four Playwright tests passed.
- Browser workflow passed: customer order answer → cited policy → new refund conversation → staff note → supervisor approval → customer outcome.
- Supporting-page navigation passed against the live API.
- Light/dark overview accessibility scans passed after fixing a contrast issue and waiting for theme transitions to settle.
- Responsive overview widths 320/768/1024/1440 and a 320px customer layout passed horizontal-overflow checks.
- Customer chat accessibility scan passed.
- Evaluation: 12/12 guarded outcomes, 5/12 retrieval-only baseline; 12/12 intent classifications. This is in-sample deterministic regression, not real-world accuracy.

## Limits of the evidence

Automated axe scans are not a WCAG certification or a complete manual assistive-technology review. Provider timeout checks use a controlled test provider, not a live paid LLM. SQLite concurrency tests do not establish PostgreSQL behavior. Docker and PostgreSQL were not available on the local host; their configuration and CI job require execution evidence. No cloud deployment, load test or production security assessment was performed.

The current FastAPI/Starlette stack emits a deprecation notice for its HTTPX test adapter; tests pass. This should be addressed when upgrading the supported test-client stack, not hidden by suppressing all warnings.

Screenshots in `docs/screenshots/` are actual browser captures of the synthetic test workspace and may show counts different from a freshly seeded local workspace.
