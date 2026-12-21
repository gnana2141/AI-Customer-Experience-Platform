# Market context, risks and retrospective

## Market and competitive context

Official product documentation demonstrates that knowledge-backed support automation, human handoff and connected context are established product categories. This is not evidence that SolveMeld is uniquely differentiated or commercially validated.

| Reference | Documented capability | Implication for the portfolio |
|---|---|---|
| [Intercom: Fin AI Agent explained](https://www.intercom.com/help/en/articles/7120684-fin-ai-agent-explained) | AI support answers and human handoff | Show the quality and continuity of a handoff, not just a chatbot |
| [Zendesk: About AI agents](https://support.zendesk.com/hc/en-us/articles/6970583409690-About-AI-agents) | Support automation from self-service to integrated workflows | Demonstrate an actual workflow boundary, not decorative agent cards |
| [Salesforce: customer-service agents](https://www.salesforce.com/agentic-transformation/service/) | Agents using customer data and business knowledge, with permitted actions | Make data access and action authorization inspectable |

Sources reviewed for this implementation on 2026-12-19. Vendor capabilities are vendor-described, not independently benchmarked. No vendor performance, pricing, market-size or market-share figures are used. The original interface does not copy a proprietary product layout or branding.

SolveMeld's portfolio emphasis is transparency: deterministic replay, evidence-linked responses, server-side approval, auditable decisions, and candid scope. Those are demonstration goals, not assertions that competitors lack those features.

## Risk register

| Risk | Likelihood / impact (assumed) | Implemented mitigation | Remaining work / owner role |
|---|---|---|---|
| Unsupported confident answer | Medium / high | Approved evidence and exact demo response contract; fallback | Held-out evaluation and live-provider validation / AI engineering |
| Unauthorized refund | Medium / high | Supervisor/admin server-side gate | Production identity and step-up controls / security |
| Duplicate refund | Medium / high | Conditional transitions, transaction, unique order execution | External payment outbox/reconciliation / backend |
| Cross-customer leakage | Medium / high | Session-derived ownership, response allowlists, private-note exclusion | Multi-tenant architecture and security review / backend |
| Sensitive input stored | Medium / high | Input caps and best-effort masking | Comprehensive PII policy, retention and deletion / privacy |
| Demo entry accidentally public | Medium / high | Explicit demo flag, synthetic-only account, deployment warnings | Disable demo entry and harden hosting / operations |
| Misleading success claims | High / medium | Metric definitions, seed labels, evaluation limitations | Real research and pilot measurement / product |
| Scaling assumptions fail | Medium / medium | Small local scope and explicit limits | Shared throttling, pagination and load tests / platform |
| Accessibility gaps beyond automation | Medium / medium | Axe scans, responsive checks and semantic controls | Assistive-technology and moderated usability review / design |
| External service drift | Medium / medium | Locked dependencies, CI and isolated integration tests | Dependency updates and deployment checks / platform |

## Retrospective: first build

**What was demonstrated:** the browser can carry a synthetic order query into a cited answer, then carry a refund request through supervisor review to the customer's final response. Backend tests exercise unauthorized access, replay, concurrent decisions, knowledge gaps and provider failure.

**What changed from the broad brief:** a directly authored design system replaced extra UI framework dependencies; deterministic lexical retrieval replaced premature vector infrastructure; a small state machine replaced a workflow framework; polling replaced realtime infrastructure. The approved module boundaries remain, but deferred functionality is labeled instead of hidden behind inactive controls.

**Observed defects and corrections:** the initial evaluation missed two refund paraphrases because lexical overlap was insufficient; intent enrichment corrected the in-sample cases. Browser scanning found a low-contrast label; the color was darkened. Theme tests were synchronized with the CSS transition so contrast is checked at the settled state. Refund tests confirmed that a second request cannot change an already-refunded order.

**What remains unknown:** customer demand, operational workload mix, real-user comprehension, accessibility with assistive technologies, production latency, generative model reliability and cost. These need evidence, not a more elaborate dashboard.

**Next learning milestone:** observe five independent users completing the demo and capture where they misunderstand the assistant, sources, or approval state. Then specify the knowledge-ingestion/provider slice with a held-out evaluation set.
