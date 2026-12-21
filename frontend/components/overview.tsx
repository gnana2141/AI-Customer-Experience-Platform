import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Bot,
  CircleCheck,
  Clock3,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { Conversation, Metrics, User } from "@/lib/types";
import { initials, time } from "@/lib/api";
import { Badge, Empty } from "./ui";

export function Overview({
  metrics: m,
  conversations,
  user,
  openInbox,
  openEvaluation,
  days,
  setDays,
  includeSeeded,
  setIncludeSeeded,
}: {
  metrics: Metrics;
  conversations: Conversation[];
  user: User;
  openInbox: (id?: string) => void;
  openEvaluation: () => void;
  days: number;
  setDays: (n: number) => void;
  includeSeeded: boolean;
  setIncludeSeeded: (v: boolean) => void;
}) {
  const active = conversations
    .filter((c) => ["human_queue", "pending_approval"].includes(c.status))
    .slice(0, 4);
  const max = Math.max(...m.series.map((p) => p.count), 1);
  const latest = m.series.slice(-7);
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR SUPPORT, IN FOCUS</div>
          <h1>A little clarity. A lot of progress.</h1>
          <p>
            Welcome back, {user.name.split(" ")[0]}. Here’s what’s happening in
            your workspace.
          </p>
        </div>
        <a
          className="button primary"
          href="/chat"
          target="_blank"
          rel="noreferrer"
        >
          Try customer chat <ArrowUpRight size={16} />
        </a>
      </div>
      <div className="overview-toolbar">
        <div className="live-label">
          <span /> Workspace overview <small>• Updates every 5 seconds</small>
        </div>
        <div className="toolbar-controls">
          <label className="check-label">
            <input
              type="checkbox"
              checked={includeSeeded}
              onChange={(e) => setIncludeSeeded(e.target.checked)}
            />{" "}
            Include seeded scenarios
          </label>
          <select
            aria-label="Date range"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          >
            <option value={1}>Last 24 hours</option>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
          </select>
        </div>
      </div>
      <div className="metric-grid">
        <Metric
          title="Conversations"
          value={m.total.toString()}
          detail={`${m.seeded} seeded · ${m.total - m.seeded} submitted`}
          icon={<MessagesSquare size={18} />}
        />
        <Metric
          title="AI resolved"
          value={m.ai_resolved.toString()}
          detail="Grounded, deterministic answers"
          icon={<Sparkles size={18} />}
        />
        <Metric
          title="Resolution rate"
          value={m.resolution_rate === null ? "—" : `${m.resolution_rate}%`}
          detail="AI + human resolved / total"
          icon={<CircleCheck size={18} />}
        />
        <Metric
          title="Awaiting approval"
          value={m.pending_approval.toString()}
          detail="A human decision comes next"
          icon={<ShieldCheck size={18} />}
          attention={m.pending_approval > 0}
        />
      </div>
      <div className="overview-middle">
        <section className="panel volume-panel">
          <div className="panel-heading">
            <div>
              <h2>Conversation activity</h2>
              <p>Actual conversations created · UTC</p>
            </div>
            <span className="chart-legend">
              <span /> Conversations
            </span>
          </div>
          <div
            className="bar-chart"
            role="img"
            aria-label={latest
              .map((p) => `${p.date}: ${p.count} conversations`)
              .join(", ")}
          >
            <div className="chart-y">
              <span>{max}</span>
              <span>{Math.floor(max / 2)}</span>
              <span>0</span>
            </div>
            <div className="chart-bars">
              {latest.map((p, i) => (
                <div className="chart-column" key={p.date}>
                  <div className="bar-track">
                    <span
                      className={`bar ${i === latest.length - 1 ? "current" : ""}`}
                      style={{ height: `${(p.count / max) * 100}%` }}
                    >
                      {p.count > 0 && <b>{p.count}</b>}
                    </span>
                  </div>
                  <span>
                    {new Date(`${p.date}T12:00:00Z`).toLocaleDateString(
                      "en-US",
                      { weekday: "short", timeZone: "UTC" },
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="chart-footer">
            <span>
              <Clock3 size={14} />{" "}
              {m.average_response_ms === null
                ? "No responses yet"
                : `${m.average_response_ms} ms average orchestration time`}
            </span>
            <span>Local demo · not an SLA</span>
          </div>
        </section>
        <section className="panel resolution-panel">
          <div className="panel-heading">
            <div>
              <h2>A path for every request</h2>
              <p>Current resolution distribution</p>
            </div>
            <ArrowDownLeft size={19} />
          </div>
          <div className="resolution-total">
            <strong>{m.total}</strong>
            <span>
              conversations
              <br />
              in this window
            </span>
          </div>
          <div className="segment-bar" aria-hidden="true">
            {[
              { n: m.ai_resolved, c: "green" },
              { n: m.human_resolved, c: "sage" },
              { n: m.human_queue, c: "ink" },
              { n: m.pending_approval, c: "amber" },
            ].map((s) => (
              <span className={s.c} key={s.c} style={{ flex: s.n || 0.001 }} />
            ))}
          </div>
          <div className="distribution">
            {[
              ["AI resolved", m.ai_resolved, "green"],
              ["Human resolved", m.human_resolved, "sage"],
              ["Human queue", m.human_queue, "ink"],
              ["Awaiting approval", m.pending_approval, "amber"],
            ].map(([name, n, c]) => (
              <div key={name}>
                <span>
                  <i className={String(c)} />
                  {name}
                </span>
                <strong>{n}</strong>
              </div>
            ))}
          </div>
        </section>
      </div>
      <div className="overview-bottom">
        <section className="panel attention-panel">
          <div className="panel-heading">
            <div>
              <h2>
                Ready for a human touch{" "}
                <span className="count-pill">{active.length}</span>
              </h2>
              <p>Requests that need your team’s expertise.</p>
            </div>
            <button className="text-button" onClick={() => openInbox()}>
              View inbox <ArrowRight size={15} />
            </button>
          </div>
          {active.length ? (
            <div className="attention-list">
              {active.map((c) => (
                <button
                  className="attention-row"
                  onClick={() => openInbox(c.id)}
                  key={c.id}
                >
                  <span className="avatar">{initials(c.customer_name)}</span>
                  <span className="attention-copy">
                    <strong>{c.customer_name}</strong>
                    <span>{c.subject}</span>
                  </span>
                  <Badge value={c.status} />
                  <span className="row-time">{time(c.updated_at)}</span>
                  <ArrowUpRight size={16} />
                </button>
              ))}
            </div>
          ) : (
            <Empty
              title="The queue is clear"
              detail="New customer requests that need a specialist will appear here."
            />
          )}
        </section>
        <section className="responsible-card">
          <div className="responsible-icon">
            <Bot size={23} />
            <span className="pulse-dot" />
          </div>
          <span className="eyebrow">AUTOMATION WITH ACCOUNTABILITY</span>
          <h2>
            Fast answers.
            <br />
            Thoughtful boundaries.
          </h2>
          <p>
            Every automated answer has a source. Every refund needs a person.
            Every decision leaves a trace.
          </p>
          <button className="text-button" onClick={openEvaluation}>
            Explore AI evaluation <ArrowRight size={16} />
          </button>
        </section>
      </div>
      <div className="workspace-footnote">
        <ShieldCheck size={14} /> Synthetic data only. Metrics reflect recorded
        demo events; they are not real-world business results.
      </div>
    </>
  );
}
function Metric({
  title,
  value,
  detail,
  icon,
  attention = false,
}: {
  title: string;
  value: string;
  detail: string;
  icon: React.ReactNode;
  attention?: boolean;
}) {
  return (
    <section className={`metric ${attention ? "attention" : ""}`}>
      <div className="metric-title">
        {title}
        <span>{icon}</span>
      </div>
      <strong className="metric-value">{value}</strong>
      <p>{detail}</p>
    </section>
  );
}
