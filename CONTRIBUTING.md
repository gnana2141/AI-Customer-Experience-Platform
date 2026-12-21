# Contributing

Start with `spec/capability-map.md`, the relevant module spec and `docs/decisions.md`. Keep a change focused and preserve the explicit boundary between implemented, simulated and planned capabilities.

1. Create a short-lived `codex/` or feature branch.
2. Add a failing behavior test for a nontrivial workflow change.
3. Keep authorization and side effects in server application services.
4. Run backend lint/tests, frontend lint/types/build and relevant browser checks from the README.
5. Update API/product limitations and migration history when behavior changes.
6. Inspect staged files for generated credentials, databases and secrets before committing.

Use conventional descriptive commit messages. Never edit an already-shipped migration to change its meaning. Add a new revision. Never remove a failing safety test to make CI pass. Package installation uses the existing lockfiles and disables lifecycle scripts; inspect any necessary exception before enabling it.

Browser tests use disposable data. Product screenshots must come from actual application behavior and must remain labeled as synthetic examples. No invented adoption, accuracy or cost-saving claims.
