# Measurement and experimentation

## Implemented metrics

All time windows use UTC and filter conversation creation time. The dashboard reflects current state of that cohort, not an immutable historical snapshot.

| Metric | Formula / event source | Important qualification |
|---|---|---|
| Total conversations | Count created in selected window | Can include/exclude labeled seed executions |
| AI resolved | Current `ai_resolved` count | Deterministic workflow, not live LLM resolution |
| Human resolved | Current `human_resolved` count | Includes approved and rejected refund decisions |
| Resolution rate | (AI + human resolved) / total | Empty denominator displays an em dash; not FCR |
| Pending approval | Current `pending_approval` count | A queue count, not money owed |
| Response timing | Mean latest workflow runtime per conversation | Excludes network, polling, human wait and end-to-end service time |
| Activity | Conversation creation count by UTC date | Last 7 plotted days for overview; raw API supports up to 14 plot buckets |
| Model tokens and model cost | Zero in deterministic mode | Not an estimate of total hosting/engineering cost |

## Desired KPIs (not yet measured)

FCR: resolved without another contact for the same issue within an agreed observation window. AHT: agent active work time, requiring reliable start/pause/finish instrumentation. CSAT: favorable survey responses / all submitted responses, with response rate and sample size. SLA compliance: eligible requests within policy threshold / eligible requests, with timezone, business-hours and exclusion definitions. Cost per resolution: allocated model + infrastructure + labor cost / validated resolutions. Groundedness: supported factual claims / reviewed claims. None has a validated improvement result today.

## Instrumentation plan

Implemented audit events: `session.created`, `demo.customer_started`, `conversation.created`, `conversation.seeded`, `conversation.routed`, `assistant.responded`, `customer.followup`, `agent.note_added`, `agent.replied`, `refund.requested`, `refund.approved`, `refund.rejected`.

Fields: event ID, UTC timestamp, actor label, conversation reference and a safe operational detail. Message contents and credentials are excluded from audit details. Customer-entered messages use best-effort masking before persistence. Audit records are database records, not an immutable compliance log.

Next: explicit resolution/reopen events, response-delivered timestamps, active agent time, survey invitations/responses, provider usage receipts, evaluation version/run IDs and cost configuration. Build deletion/export and retention alongside collection, not later. No third-party analytics SDK is connected.

## Evaluation protocol

`evaluation/scenarios.json` defines 12 authored synthetic requests with expected intent and outcome. The baseline answers whenever approved lexical retrieval finds a passage; it has no ownership, safety or approval control. The guarded path adds context, intent-enriched retrieval, authorization-sensitive routing and abstention. The comparison measures **expected routing outcome**, not generated-language quality or real-world task success.

The same cases were used while developing rules, so this is an in-sample regression comparison. The first run exposed two lexical misses; intent-enriched queries fixed those. The final 12/12 result is useful as a regression check and cannot support “100% accurate AI” claims. Counterfactuals, typos, paraphrases, multilingual inputs and larger unseen cases are required next. The baseline is intentionally minimal and is not a competitor benchmark.

## Proposed experiments

| Hypothesis | Design | Primary measure | Guardrail / stop condition |
|---|---|---|---|
| A cited answer reduces confusion | Moderated synthetic tasks, compare with answer lacking source affordance | Correct next-step comprehension | No hidden unsupported claim; qualitative confusion notes |
| Handoff context reduces rework | Counterbalanced agent tasks with/without context panel | Time to a correct action and repeated questions | Decision accuracy may not decrease |
| Human approval prevents unsafe outcomes | Adversarial synthetic request set and parallel submissions | Unauthorized/duplicate mock executions | Any execution is a release blocker |
| Semantic retrieval improves coverage | Held-out policies/queries, fixed lexical baseline | Retrieval recall@k and grounded answer accuracy | No increase in cross-customer retrieval or unsupported answers |

Before a real pilot, preregister eligibility, randomization unit, minimum detectable effect, sample-size calculation, observation duration and analysis exclusions. These depend on measured baseline traffic; inventing a sample-size number now would be misleading. No real customers have been enrolled.
