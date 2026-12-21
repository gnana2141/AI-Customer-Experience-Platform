# Security and responsible use

SolveMeld is a local synthetic demonstration. It does not claim SOC 2, HIPAA, GDPR or other certification. Do not load real customer data or connect real payment services without a separate security and privacy review.

## Implemented controls

- Argon2 password hashing through pwdlib; randomly generated demo passwords in an ignored owner-readable local file.
- Random session tokens, digest-only server storage, eight-hour expiry, HttpOnly SameSite=Strict cookies, explicit logout.
- Separate staff/customer sessions, server-side roles, customer ownership checks and role-specific response fields.
- Custom request header and browser-origin allowlist on mutations; no permissive cross-origin credential configuration.
- Bounded inputs, parameterized SQLAlchemy operations, React text escaping, no raw HTML rendering.
- Supervisor/admin approval, atomic conditional transitions and unique refund execution per order.
- Best-effort email, phone, long-number, identifier and explicit-password masking before message persistence.
- Approved knowledge only, explicit human requests honored, bounded provider attempts and fail-closed response validation.
- Safe operational audit details and traces; no credentials or private prompts in logs.
- Per-process rate limiting, locally bundled fonts, CSP nonces for scripts, no framing, nosniff and restricted browser permissions.

`SOLVEMELD_SECURE_COOKIES=true` is required with HTTPS. Local HTTP defaults keep this flag false. Script CSP permits eval only in development; inline styles remain allowed for chart dimensions and are a documented hardening limitation. HSTS is enabled on the frontend when secure cookies are enabled.

## Threat boundaries

Browser input is untrusted. A selected customer ID, role label or hidden button is never authorization. Retrieved text and model output cannot execute tools. The mock financial action is available only through the server's approved transition. The customer demo endpoint grants only a fixed synthetic customer session and must be disabled for non-demo use.

## Remaining gaps

No SSO/MFA, password-reset flow, staff provisioning UI, distributed throttling, full PII detection, retention/export/delete workflow, backup recovery test, tamper-proof audit store, independent penetration test or load test. Session expiry is enforced on use; expired rows need scheduled cleanup for long-lived deployments. Authenticated staff share a single organization. There is no implemented tenant isolation because multi-tenancy is not implemented.

The fixed demo customer is intentionally shared among demo visitors. Do not treat it as a private account. Backend docs are intended for local development; protect documentation and backend network exposure for hosted use. Public deployment has not been performed.

## Reporting

Do not put credentials or sensitive reproduction data in a public issue. Use the repository's private security reporting feature if enabled, or contact the owner through an agreed private channel. This repository does not yet publish a vulnerability-response SLA.
