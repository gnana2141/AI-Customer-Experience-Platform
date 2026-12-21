"use client";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  CircleHelp,
  GitBranch,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { api, initials, label, money } from "@/lib/api";
import type {
  Approval,
  Audit,
  Conversation,
  Customer,
  Evaluation,
  Knowledge,
  User,
} from "@/lib/types";
import { Badge, Empty, ErrorNotice, Loading } from "./ui";

export function SupportingView({
  view,
  conversations,
  openInbox,
  user,
}: {
  view: string;
  conversations: Conversation[];
  openInbox: (id: string) => void;
  user: User;
}) {
  const [data, setData] = useState<{
    customers?: Customer[];
    knowledge?: Knowledge[];
    approvals?: Approval[];
    audit?: Audit[];
    evaluation?: Evaluation;
  }>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const load = useCallback(async () => {
    const endpoints: Record<string, string> = {
      "Customer 360": "customers",
      "Knowledge Base": "knowledge",
      Workflows: "approvals",
      "Audit Logs": "audit",
      "AI Evaluation": "evaluation",
    };
    const endpoint = endpoints[view];
    if (!endpoint) return;
    setLoading(true);
    setError("");
    try {
      const result = await api(`/${endpoint}`);
      setData({ [endpoint]: result });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [view]);
  useEffect(() => {
    setData({});
    setSearch("");
    void load();
  }, [view, load]); // each view owns a fresh read
  const descriptions: Record<string, string> = {
    "Customer 360":
      "The people behind the conversations. Synthetic profiles, real context.",
    "Knowledge Base": "Approved sources behind every grounded answer.",
    Workflows: "Sensitive actions move forward with a human decision.",
    "AI Agents": "Eight bounded steps. One accountable resolution path.",
    "Routing Rules": "Understand why a conversation goes where it does.",
    "AI Evaluation":
      "Reproducible scenarios. Measured outcomes. Visible limitations.",
    "Audit Logs": "A record of actions, handoffs, and decisions.",
    Settings: "Your workspace identity and demo configuration.",
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">CONNECTED CUSTOMER EXPERIENCE</div>
          <h1>{view}</h1>
          <p>{descriptions[view]}</p>
        </div>
        {["Customer 360", "Knowledge Base", "Audit Logs"].includes(view) && (
          <div className="search-field">
            <Search size={16} />
            <input
              aria-label={`Search ${view}`}
              placeholder="Search…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}
        {view === "AI Evaluation" && (
          <button className="button primary" onClick={load} disabled={loading}>
            Run evaluation <ArrowRight size={16} />
          </button>
        )}
      </div>
      {error && <ErrorNotice message={error} retry={load} />}{" "}
      {loading ? (
        <Loading />
      ) : (
        <>
          {view === "Customer 360" && (
            <div className="customer-grid">
              {data.customers
                ?.filter((c) =>
                  `${c.name} ${c.email}`
                    .toLowerCase()
                    .includes(search.toLowerCase()),
                )
                .map((c) => (
                  <article className="panel customer-card" key={c.id}>
                    <div className="customer-card-head">
                      <span className="avatar large">{initials(c.name)}</span>
                      <div>
                        <h2>{c.name}</h2>
                        <p>{c.email}</p>
                      </div>
                      <span className="badge neutral">{c.segment}</span>
                    </div>
                    <div className="customer-details">
                      <span>{c.language}</span>
                      <span>{c.conversations.length} conversations</span>
                      <span>Synthetic customer</span>
                    </div>
                    <h3>Orders</h3>
                    {c.orders.map((o) => (
                      <div className="customer-order" key={o.id}>
                        <div>
                          <strong>{o.id}</strong>
                          <p>{o.product}</p>
                        </div>
                        <div>
                          <strong>{money(o.amount_cents)}</strong>
                          <p>{label(o.status)}</p>
                        </div>
                      </div>
                    ))}
                    <h3>Conversation history</h3>
                    {c.conversations.length ? (
                      c.conversations.map((v) => (
                        <button
                          className="history-row"
                          key={v.id}
                          onClick={() => openInbox(v.id)}
                        >
                          <span>{v.subject}</span>
                          <ArrowRight size={14} />
                        </button>
                      ))
                    ) : (
                      <p className="muted">No conversations yet.</p>
                    )}
                  </article>
                ))}
            </div>
          )}
          {view === "Knowledge Base" && (
            <>
              <div className="info-strip">
                <BookOpen size={17} />
                <span>
                  Approved, versioned demo policies · Deterministic lexical
                  retrieval · Document ingestion and vector search are planned.
                </span>
              </div>
              <div className="knowledge-grid">
                {data.knowledge
                  ?.filter((k) =>
                    `${k.title} ${k.content}`
                      .toLowerCase()
                      .includes(search.toLowerCase()),
                  )
                  .map((k) => (
                    <article className="panel knowledge-card" key={k.id}>
                      <div className="document-icon">
                        <FileIcon />
                      </div>
                      <span className="badge ai_resolved">
                        Approved · v{k.version}
                      </span>
                      <h2>{k.title}</h2>
                      <p>{k.content}</p>
                      <div className="knowledge-footer">
                        <code>{k.id}</code>
                        <span>{label(k.intent)}</span>
                      </div>
                    </article>
                  ))}
              </div>
            </>
          )}
          {view === "Workflows" && (
            <>
              <div className="workflow-explainer">
                <div>
                  <span className="step-number">01</span>
                  <h2>Request</h2>
                  <p>Customer asks for a refund.</p>
                </div>
                <ArrowRight />
                <div>
                  <span className="step-number">02</span>
                  <h2>Review</h2>
                  <p>Supervisor records a decision.</p>
                </div>
                <ArrowRight />
                <div>
                  <span className="step-number">03</span>
                  <h2>Execute once</h2>
                  <p>Mock order and audit update atomically.</p>
                </div>
              </div>
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Refund approval ledger</h2>
                    <p>Amounts are synthetic. No real funds move.</p>
                  </div>
                  <ShieldCheck size={19} />
                </div>
                {data.approvals?.length ? (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Order</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th>Decision reason</th>
                          <th>Conversation</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.approvals.map((a) => (
                          <tr key={a.id}>
                            <td>
                              <strong>{a.order_id}</strong>
                            </td>
                            <td>{money(a.amount_cents)}</td>
                            <td>
                              <Badge value={a.status} />
                            </td>
                            <td>{a.reason || "Awaiting supervisor review"}</td>
                            <td>
                              <button
                                className="text-button"
                                onClick={() => openInbox(a.conversation_id)}
                              >
                                Open review <ArrowRight size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <Empty
                    title="No refund requests"
                    detail="Ask for a refund in customer chat to start this workflow."
                  />
                )}
              </section>
            </>
          )}
          {view === "AI Agents" && (
            <>
              <div className="info-strip">
                <Sparkles size={18} />
                <span>
                  Explicit state machine · Two answer attempts maximum ·
                  1.5-second deadline per attempt · No live LLM connected
                </span>
              </div>
              <div className="agent-grid">
                {[
                  [
                    "Compliance",
                    "Masks selected sensitive patterns and flags unsafe requests.",
                  ],
                  [
                    "Intent recognition",
                    "Classifies order-status and refund requests using deterministic rules.",
                  ],
                  [
                    "Customer context",
                    "Loads orders scoped to the authenticated synthetic customer.",
                  ],
                  [
                    "Knowledge retrieval",
                    "Matches approved passages and records source identifiers.",
                  ],
                  [
                    "Routing",
                    "Chooses a cited answer, approval queue, or human handoff.",
                  ],
                  [
                    "Resolution",
                    "Produces a source-based response without executing financial actions.",
                  ],
                  [
                    "Escalation",
                    "Preserves conversation history when human attention is required.",
                  ],
                  [
                    "Quality evaluation",
                    "Enforces the exact deterministic answer contract; abstains otherwise.",
                  ],
                ].map(([name, description], index) => (
                  <article className="panel agent-card" key={name}>
                    <div>
                      <span className="step-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="badge ai_resolved">Configured</span>
                    </div>
                    <h2>{name}</h2>
                    <p>{description}</p>
                  </article>
                ))}
              </div>
              <section className="panel recent-traces">
                <div className="panel-heading">
                  <h2>Inspect a recorded run</h2>
                  <span className="tiny-label">OPERATIONAL TRACE ONLY</span>
                </div>
                {conversations.slice(0, 5).map((c) => (
                  <button
                    className="history-row"
                    key={c.id}
                    onClick={() => openInbox(c.id)}
                  >
                    <span>
                      {c.customer_name} · {c.subject}
                    </span>
                    <ArrowRight size={15} />
                  </button>
                ))}
              </section>
            </>
          )}
          {view === "Routing Rules" && (
            <>
              <div className="info-strip">
                <GitBranch size={17} />
                <span>
                  These are the active server-side rules. In-app rule editing
                  and workload optimization are planned.
                </span>
              </div>
              <section className="panel">
                <div className="panel-heading">
                  <h2>Routing policy · v1</h2>
                  <span className="badge neutral">Read-only configuration</span>
                </div>
                {[
                  [
                    "Safety flag",
                    "Any request with a safety concern",
                    "Human queue",
                    "No automated business action.",
                  ],
                  [
                    "Unknown or unsupported",
                    "Intent not covered, ambiguous order, or missing policy",
                    "Human queue",
                    "Abstain; preserve context.",
                  ],
                  [
                    "Refund request",
                    "Owned order and approved refund policy",
                    "Supervisor approval",
                    "Require a recorded human decision.",
                  ],
                  [
                    "Order-status request",
                    "Owned order and matching approved policy",
                    "Deterministic assistant",
                    "Answer with order context and a citation.",
                  ],
                  [
                    "Provider failure",
                    "Timeout or unverified response after bounded retry",
                    "Human queue",
                    "Fail closed and preserve history.",
                  ],
                ].map(([name, condition, destination, reason], i) => (
                  <div className="routing-rule" key={name}>
                    <span className="step-number">{i + 1}</span>
                    <div>
                      <h3>{name}</h3>
                      <p>{condition}</p>
                    </div>
                    <ArrowRight size={17} />
                    <div>
                      <strong>{destination}</strong>
                      <p>{reason}</p>
                    </div>
                  </div>
                ))}
              </section>
            </>
          )}
          {view === "AI Evaluation" && data.evaluation && (
            <EvaluationView report={data.evaluation} />
          )}
          {view === "Audit Logs" && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Workspace activity</h2>
                  <p>
                    Latest 200 events. Private message content and credentials
                    are excluded.
                  </p>
                </div>
                <span className="badge neutral">Read-only trail</span>
              </div>
              <div className="audit-list">
                {data.audit
                  ?.filter((a) =>
                    `${a.action} ${a.detail} ${a.actor}`
                      .toLowerCase()
                      .includes(search.toLowerCase()),
                  )
                  .map((a) => (
                    <article className="audit-row" key={a.id}>
                      <span className="audit-icon">
                        <Check size={15} />
                      </span>
                      <div>
                        <strong>{a.action}</strong>
                        <p>{a.detail}</p>
                        <span>
                          {a.actor}
                          {a.conversation_id && (
                            <>
                              {" "}
                              ·{" "}
                              <button
                                className="text-button inline"
                                onClick={() => openInbox(a.conversation_id!)}
                              >
                                View conversation
                              </button>
                            </>
                          )}
                        </span>
                      </div>
                      <time>
                        {new Date(a.created_at * 1000).toLocaleString()}
                      </time>
                    </article>
                  ))}
              </div>
            </section>
          )}
          {view === "Settings" && (
            <section className="panel settings-panel">
              <div className="panel-heading">
                <h2>Workspace configuration</h2>
                <span className="badge neutral">Local demo</span>
              </div>
              <dl>
                <div>
                  <dt>Signed in as</dt>
                  <dd>
                    {user.name} · {user.email}
                  </dd>
                </div>
                <div>
                  <dt>Role</dt>
                  <dd>{label(user.role)}</dd>
                </div>
                <div>
                  <dt>AI mode</dt>
                  <dd>Deterministic rules and lexical retrieval</dd>
                </div>
                <div>
                  <dt>Organization</dt>
                  <dd>Single synthetic retail workspace</dd>
                </div>
                <div>
                  <dt>Channels</dt>
                  <dd>
                    Web chat implemented; email, SMS, social and voice planned
                  </dd>
                </div>
                <div>
                  <dt>Financial services</dt>
                  <dd>Mock order ledger only</dd>
                </div>
                <div>
                  <dt>Refresh</dt>
                  <dd>Polling every 4–5 seconds while the page is open</dd>
                </div>
                <div>
                  <dt>Session</dt>
                  <dd>HttpOnly cookie · 8-hour expiry</dd>
                </div>
              </dl>
              <div className="info-strip">
                <CircleHelp size={18} />
                <span>
                  Configuration is managed through environment variables and
                  source-controlled policies. This demo does not claim
                  regulatory certification.
                </span>
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}
function FileIcon() {
  return <BookOpen size={24} />;
}
function EvaluationView({ report: r }: { report: Evaluation }) {
  return (
    <>
      <div className="metric-grid evaluation-metrics">
        {[
          ["Scenarios", r.count],
          ["Intent accuracy", `${r.intent_accuracy}%`],
          ["Guarded workflow pass", `${r.agentic_pass_rate}%`],
          ["Retrieval-only baseline", `${r.baseline_pass_rate}%`],
        ].map(([title, value]) => (
          <section className="metric" key={title}>
            <div className="metric-title">{title}</div>
            <strong className="metric-value">{value}</strong>
            <p>{r.dataset}</p>
          </section>
        ))}
      </div>
      <div className="info-strip">
        <CircleHelp size={18} />
        <span>{r.limitations}</span>
      </div>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Scenario results</h2>
            <p>Fresh execution · {r.duration_ms} ms total runtime</p>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Customer scenario</th>
                <th>Expected</th>
                <th>Guarded workflow</th>
                <th>Baseline</th>
              </tr>
            </thead>
            <tbody>
              {r.rows.map((row) => (
                <tr key={row.message}>
                  <td>{row.message}</td>
                  <td>{label(row.outcome)}</td>
                  <td>
                    <span className={`result ${row.passed ? "pass" : "fail"}`}>
                      {row.passed ? "Pass" : "Fail"}
                    </span>{" "}
                    {label(row.actual)}
                  </td>
                  <td>
                    <span
                      className={`result ${row.baseline_passed ? "pass" : "fail"}`}
                    >
                      {row.baseline_passed ? "Pass" : "Fail"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
