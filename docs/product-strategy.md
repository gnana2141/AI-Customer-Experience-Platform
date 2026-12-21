# SolveMeld product portfolio

## Vision and product thesis

Help support teams resolve routine requests with evidence while retaining clear human control over consequential actions. The initial wedge is retail order support: order tracking is repetitive and bounded; refunds expose the authorization, context and trust problems that a credible system must address.

This is a portfolio demonstration of product and engineering decisions. No customer interviews, adoption, financial impact or satisfaction improvements have been validated.

## Hypothetical personas and Jobs-to-be-Done

| Assumed persona | Situation and job | Friction hypothesis | Product response |
|---|---|---|---|
| Customer Maya | When delivery is unclear, help me understand the next step without repeating myself | Missing context and uncertain promises | Owned order lookup, cited answer and preserved history |
| Support agent Jamie | When automation hands off, help me continue with the facts already gathered | Re-reading multiple systems and unclear responsibility | Conversation, customer context, source and routing explanation together |
| Supervisor Sam | When a refund is proposed, help me make and explain a safe decision | Duplicated actions or no reliable audit | Role-gated review, recorded reason and execute-once ledger |
| Support operations lead | When we change automation, help me know whether it is helping safely | Attractive but poorly defined metrics | Reproducible evaluation and event-derived counters |

Research plan: interview five agents and three supervisors at small/midsize retail teams; observe ten consenting, anonymized order/refund interactions; test the prototype with five participants. Do not recruit or contact anyone without separate authorization. Validate whether order status/refunds are a material workload before expanding channel breadth.

## Journey map

| Stage | Customer need | Team need | Failure to prevent | Evidence |
|---|---|---|---|---|
| Ask | Explain the issue simply | Capture identity and request | Cross-customer lookup | Ownership tests |
| Understand | Receive a relevant answer | See intent/context | Unsupported confident claims | Approved citation or abstention |
| Handoff | Avoid repeating the story | Preserve messages and why it escalated | Dropped context | Browser handoff test |
| Decide | Know what happens next | Authorize sensitive work | Agent bypass or duplicate refund | Role/concurrency tests |
| Close | Understand the outcome | Record what changed | Silent action or misleading resolution | Customer reply and audit event |
| Learn | Better future service | Measure reliable outcomes | Fabricated business success | Reproducible report and metric definitions |

## PRD: first vertical slice

**Users:** synthetic customers, support agents, supervisors and administrators. **Scope:** one organization, web chat, order status, refund review, a shared staff workspace, knowledge citations, safe traces and measured outcomes.

Functional acceptance criteria:

1. A customer can submit a request and read only their own history.
2. An order-status answer uses an owned order and approved policy, and includes a versioned citation.
3. Unsupported requests, explicit requests for a human, missing policy and provider failure hand off rather than inventing an answer.
4. A refund request cannot execute a financial action; a supervisor/admin must record an approval or rejection.
5. Repeated or concurrent approval cannot execute the mock refund twice, including across different requests for the same order.
6. Staff see full context and private notes; customers never see those notes or execution traces.
7. Metrics change from persisted request/resolution state; seeded scenarios are labeled and optionally excluded.
8. The local demo runs without paid credentials. Tests and setup are reproducible.

Nonfunctional acceptance: bounded message lengths and workflow attempts, generated credentials, ownership/role tests, accessible controls, tested mobile widths, explicit empty/error states and a production build. These do not establish a production availability, latency or compliance guarantee.

Non-goals: real payments/channels, enterprise SSO, multi-tenancy, full RAG ingestion, live LLM quality, configurable routing, multilingual support or regulatory certification.

## RICE prioritization (illustrative assumptions)

Reach is hypothetical affected requests per month for one pilot team, impact uses 0.25/0.5/1/2/3, confidence is an assumption fraction, and effort is illustrative person-weeks. Score = reach × impact × confidence / effort. Estimates have not been calibrated with customer data.

| Capability | Reach | Impact | Confidence | Effort | Score | Decision |
|---|---:|---:|---:|---:|---:|---|
| Order-status slice | 500 | 2 | 0.60 | 2 | 300 | First demonstrable value |
| Refund approval safety | 150 | 3 | 0.70 | 2 | 157.5 | Safety prerequisite regardless of score |
| Handoff context | 200 | 2 | 0.65 | 2 | 130 | Required for trust and continuity |
| Knowledge ingestion/vector retrieval | 500 | 2 | 0.40 | 5 | 80 | Next evidence milestone |
| Omnichannel breadth | 800 | 1 | 0.30 | 8 | 30 | Defer until core value is validated |
| Cosmetic extra dashboards | 50 | 0.5 | 0.50 | 2 | 6.25 | Avoid without decision utility |

Scores inform sequencing, not authorization boundaries. Required controls cannot be traded away for a higher numerical score.

## Roadmap and exit gates

- **Now — approved slice:** verified chat, order answer, refund authorization, handoff, event-derived views and regression evidence.
- **Next — knowledge and live provider:** ingestion/versioning, pgvector retrieval, structured provider output, held-out scenario design. Exit only when unsupported-answer and cross-customer leakage checks pass.
- **Then — operational breadth:** configurable routing, suggestions, additional mock workflows, channel adapters. Exit when agent usability and outcome measurement are validated.
- **Later — pilot readiness:** SSO/MFA, shared limits, retention/export/delete, backups and recovery drills, load tests, incident procedures and monitored hosting.

No dates or staffing commitments are implied by this milestone sequence.

## User stories and evidence

| Story | Acceptance evidence |
|---|---|
| As a customer, I want a cited status answer for my own order | `test_order_answer_cited_and_metrics_actual` |
| As a supervisor, I want safe refund decisions | Role, rejection, concurrent-decision and duplicate-order tests |
| As an agent, I want the full handoff and private collaboration | History/private-note tests and Playwright workflow |
| As a customer, I want a person when I ask | Explicit-human-request regression |
| As an operations lead, I want reproducible automation results | `python -m evaluation.run` and UI evaluation view |

## Go-to-market hypothesis

Position the current artifact as an inspectable portfolio case study, not a production competitor. Demonstrate the workflow in three minutes, make the architecture and limitations visible, and invite structured feedback on clarity, usefulness and trust. A future design-partner pilot would target a narrow retail team with documented order/refund policies; avoid broad “AI solves support” messaging.

Pilot funnel hypotheses: qualified team → discovery → anonymized workflow mapping → controlled sandbox evaluation → limited supervised trial. Success gates should measure safe completed tasks and human workload, not only automated deflection. No pricing, pipeline or market size claims are validated.
