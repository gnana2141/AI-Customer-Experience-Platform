# SolveMeld implementation plan

Source: approved `spec/capability-map.md` and module specs. The user explicitly authorized building; no further planning approval is needed.

1. Establish the local runtime, typed data model and generated demo identities.
2. Implement and test order-status retrieval and safe abstention.
3. Implement and test refund approval, rejection, authorization and idempotency.
4. Connect the customer portal and staff inbox to these real endpoints.
5. Add event-derived overview, customer records, knowledge, traces and audits.
6. Run regression, evaluation, browser, accessibility and build checks; fix failures.
7. Document verified setup, architecture, product decisions, limitations and deployment.

The task checklist is `tasks/todo.md`. Dependency order is identity → conversations/knowledge → routing/workflows → orchestration/workspace → metrics/evaluation. SQLite is the local portability adapter; PostgreSQL is the configured deployment adapter. Vector retrieval and external channel integrations remain expansion work, visibly labeled.

## Design contract
Original editorial enterprise workspace: warm off-white canvas, ink navigation, forest-green actions, restrained amber approval signals, compact table/list density, clear typography. The inbox is a three-pane work surface on wide screens and stacked on mobile. The primary overview action launches customer chat. All controls have real behavior, labels, keyboard access, loading/error/empty states. Use native dialog semantics and semantic HTML. No external visual references were supplied; this is an original layout based on these explicit assumptions.

## Risks
- Duplicate financial action: atomic approval transition plus unique mock execution per order.
- Cross-customer exposure: derive identity from session; scope every customer read/write.
- Unsupported answers: retrieve approved text, require matching intent evidence, escalate otherwise.
- Misleading portfolio claims: report actual tests, identify deterministic simulation and deferred capabilities.
- Runtime availability: support Python 3.12/Node 22+, lock dependencies and provide Docker setup.
