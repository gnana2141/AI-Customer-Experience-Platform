"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronRight,
  Clock3,
  FileText,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { api, initials, label, money, post, time } from "@/lib/api";
import type { Conversation, User } from "@/lib/types";
import { Badge, Empty, ErrorNotice, Loading, Messages } from "./ui";

export function Inbox({
  conversations,
  initialId,
  user,
  refresh,
}: {
  conversations: Conversation[];
  initialId: string | null;
  user: User;
  refresh: () => Promise<void>;
}) {
  const [id, setId] = useState(initialId || conversations[0]?.id || "");
  const [detail, setDetail] = useState<Conversation | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [kind, setKind] = useState("reply");
  const [resolve, setResolve] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!id) return;
    let alive = true;
    setDetail(null);
    setError("");
    setDraft("");
    setReason("");
    setResolve(false);
    setNotice("");
    const load = async () => {
      try {
        const data = await api<Conversation>(`/conversations/${id}`);
        if (alive) setDetail(data);
      } catch (e) {
        if (alive) setError((e as Error).message);
      }
    };
    void load();
    const timer = setInterval(load, 4000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [id]);
  const rows = conversations.filter(
    (c) =>
      (filter === "all" || c.status === filter) &&
      `${c.customer_name} ${c.subject}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  async function reply(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return;
    setBusy(true);
    setError("");
    try {
      setDetail(
        await post<Conversation>(`/conversations/${id}/reply`, {
          body: draft,
          kind,
          resolve: kind === "reply" && resolve,
          request_key: crypto.randomUUID(),
        }),
      );
      setDraft("");
      setNotice(
        kind === "note"
          ? "Internal note saved."
          : "Reply sent to the customer.",
      );
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function decide(decision: string) {
    if (!detail?.approval) return;
    setBusy(true);
    setError("");
    try {
      await post(`/approvals/${detail.approval.id}/decision`, {
        decision,
        reason,
      });
      setDetail(await api<Conversation>(`/conversations/${id}`));
      setReason("");
      setNotice(`Refund ${decision}. Audit record saved.`);
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-heading compact">
        <div>
          <div className="eyebrow">EVERY CHANNEL. ONE CONVERSATION.</div>
          <h1>
            Unified inbox{" "}
            <span className="heading-count">{conversations.length}</span>
          </h1>
          <p>Context for your team. Continuity for your customers.</p>
        </div>
        <span className="badge neutral">Web chat · live demo</span>
      </div>
      <div className="inbox-layout">
        <section className="inbox-list panel" aria-label="Conversations">
          <div className="inbox-search">
            <Search size={16} />
            <input
              aria-label="Search conversations"
              placeholder="Search conversations…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="inbox-filter">
            <select
              aria-label="Conversation status"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">All conversations</option>
              <option value="human_queue">Human queue</option>
              <option value="pending_approval">Awaiting approval</option>
              <option value="ai_resolved">AI resolved</option>
              <option value="human_resolved">Human resolved</option>
            </select>
            <span>{rows.length}</span>
          </div>
          <div className="conversation-list">
            {rows.length ? (
              rows.map((c) => (
                <button
                  className={`conversation-row ${c.id === id ? "selected" : ""}`}
                  onClick={() => setId(c.id)}
                  key={c.id}
                >
                  <div className="conversation-top">
                    <span className="avatar small">
                      {initials(c.customer_name)}
                    </span>
                    <strong>{c.customer_name}</strong>
                    <time>{time(c.updated_at)}</time>
                  </div>
                  <p>{c.subject}</p>
                  <div className="conversation-bottom">
                    <Badge value={c.status} />
                    {c.seeded && <span className="tiny-label">SEEDED</span>}
                  </div>
                </button>
              ))
            ) : (
              <Empty
                title="No conversations"
                detail="Try another filter or start a customer chat."
              />
            )}
          </div>
        </section>
        <section
          className="conversation-detail panel"
          aria-label="Conversation workspace"
        >
          {error && <ErrorNotice message={error} />}
          <div className="sr-only" role="status">
            {notice}
          </div>
          {!id ? (
            <Empty
              title="Select a conversation"
              detail="The full conversation history will appear here."
            />
          ) : !detail ? (
            <Loading />
          ) : (
            <>
              <div className="conversation-header">
                <div>
                  <h2>{detail.customer_name}</h2>
                  <span>
                    Web chat <span className="dot-separator">·</span>{" "}
                    {detail.id.slice(0, 8)}
                  </span>
                </div>
                <Badge value={detail.status} />
              </div>
              <div className="routing-strip">
                <Sparkles size={15} />
                <span>{detail.routing_reason}</span>
              </div>
              <Messages messages={detail.messages || []} />
              <form className="reply-form" onSubmit={reply}>
                <div className="reply-tabs">
                  <button
                    type="button"
                    className={kind === "reply" ? "active" : ""}
                    onClick={() => setKind("reply")}
                  >
                    Reply to customer
                  </button>
                  <button
                    type="button"
                    className={kind === "note" ? "active" : ""}
                    onClick={() => setKind("note")}
                  >
                    Internal note
                  </button>
                </div>
                <label className="sr-only" htmlFor="reply-draft">
                  {kind === "note" ? "Internal note" : "Reply message"}
                </label>
                <textarea
                  id="reply-draft"
                  placeholder={
                    kind === "note"
                      ? "Only your team can see this note…"
                      : "Continue the conversation…"
                  }
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={4000}
                  required
                />
                <div className="reply-footer">
                  <label className="check-label">
                    <input
                      type="checkbox"
                      checked={resolve}
                      onChange={(e) => setResolve(e.target.checked)}
                      disabled={
                        kind === "note" || detail.status === "pending_approval"
                      }
                    />{" "}
                    Resolve after reply
                  </label>
                  <button
                    className="button primary small-button"
                    disabled={busy || !draft.trim()}
                  >
                    {busy
                      ? "Saving…"
                      : kind === "note"
                        ? "Save note"
                        : "Send reply"}
                    <Send size={14} />
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
        <aside className="context-panel">
          {detail && (
            <>
              <section className="panel context-card">
                <div className="context-title">
                  <h2>Customer context</h2>
                  <ShieldCheck size={16} />
                </div>
                <div className="context-person">
                  <span className="avatar large">
                    {initials(detail.customer_name)}
                  </span>
                  <strong>{detail.customer_name}</strong>
                  <span className="badge neutral">
                    {detail.segment} customer · synthetic
                  </span>
                </div>
                <dl>
                  <div>
                    <dt>Assigned to</dt>
                    <dd>{detail.owner}</dd>
                  </div>
                  <div>
                    <dt>Intent</dt>
                    <dd>{label(detail.intent)}</dd>
                  </div>
                  <div>
                    <dt>Priority</dt>
                    <dd>{label(detail.priority)}</dd>
                  </div>
                  <div>
                    <dt>Sentiment heuristic</dt>
                    <dd>{label(detail.sentiment)}</dd>
                  </div>
                </dl>
                {detail.orders?.map((o) => (
                  <div className="order-card" key={o.id}>
                    <div>
                      <strong>{o.id}</strong>
                      <span>{money(o.amount_cents)}</span>
                    </div>
                    <p>{o.product}</p>
                    <span className="tiny-label">{o.status.toUpperCase()}</span>
                  </div>
                ))}
              </section>
              {detail.approval && (
                <section className="panel approval-card">
                  <div className="context-title">
                    <h2>Refund review</h2>
                    <ShieldCheck size={17} />
                  </div>
                  <strong className="approval-amount">
                    {money(detail.approval.amount_cents)}
                  </strong>
                  <p>{detail.approval.order_id} · Mock service only</p>
                  <Badge value={detail.approval.status} />
                  {detail.approval.status === "pending" ? (
                    user.role === "agent" ? (
                      <p className="muted">
                        A supervisor or administrator must decide this request.
                      </p>
                    ) : (
                      <>
                        <label>
                          Decision reason
                          <textarea
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Record why this decision is appropriate…"
                            maxLength={1000}
                          />
                        </label>
                        <div className="approval-actions">
                          <button
                            className="button primary small-button"
                            disabled={busy || reason.trim().length < 5}
                            onClick={() => decide("approved")}
                          >
                            <Check size={14} /> Approve
                          </button>
                          <button
                            className="button secondary small-button"
                            disabled={busy || reason.trim().length < 5}
                            onClick={() => decide("rejected")}
                          >
                            Reject
                          </button>
                        </div>
                        <small>No real payment will be issued.</small>
                      </>
                    )
                  ) : (
                    <p>{detail.approval.reason}</p>
                  )}
                </section>
              )}
              <section className="panel context-card">
                <div className="context-title">
                  <h2>Execution trace</h2>
                  <Clock3 size={15} />
                </div>
                <p className="trace-disclaimer">
                  Operational steps, not hidden model reasoning.
                </p>
                <ol className="trace-list">
                  {detail.traces?.map((t) => (
                    <li key={t.step}>
                      <span className="trace-check">
                        <Check size={10} />
                      </span>
                      <div>
                        <strong>{t.step}</strong>
                        <p>{t.summary}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
              <details className="panel handoff-summary">
                <summary>
                  <FileText size={15} /> Handoff summary{" "}
                  <ChevronRight size={14} />
                </summary>
                <p>{detail.summary}</p>
                <span className="tiny-label">
                  Full message history preserved <ArrowRight size={12} />
                </span>
              </details>
            </>
          )}
        </aside>
      </div>
    </>
  );
}
