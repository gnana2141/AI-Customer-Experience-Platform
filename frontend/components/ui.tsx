import {
  ArrowUpRight,
  Check,
  Hexagon,
  LoaderCircle,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import { label, time } from "@/lib/api";
import type { Message } from "@/lib/types";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="brand">
      <span className="brand-mark">
        <Hexagon size={25} strokeWidth={2} />
        <span />
      </span>
      {!compact && (
        <span>
          SolveMeld<span className="brand-dot">.</span>
        </span>
      )}
    </div>
  );
}
export function Badge({ value }: { value: string }) {
  return (
    <span className={`badge ${value}`}>
      <span className="status-dot" />
      {label(value)}
    </span>
  );
}
export function Empty({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="empty">
      <MessageSquare size={28} />
      <h3>{title}</h3>
      <p>{detail}</p>
    </div>
  );
}
export function Loading() {
  return (
    <div className="loading" role="status">
      <LoaderCircle className="spin" size={22} /> Loading workspace…
    </div>
  );
}
export function ErrorNotice({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <div className="error" role="alert">
      <span>{message}</span>
      {retry && (
        <button className="text-button" onClick={retry}>
          Try again <ArrowUpRight size={14} />
        </button>
      )}
    </div>
  );
}
export function Messages({ messages }: { messages: Message[] }) {
  return (
    <div className="messages" aria-live="polite" aria-relevant="additions text">
      {messages.map((m) => (
        <article className={`message ${m.role}`} key={m.id}>
          <div className="message-meta">
            <span>
              {m.role === "assistant" ? (
                <>
                  <Sparkles size={13} /> SolveMeld assistant
                </>
              ) : m.role === "customer" ? (
                "Customer"
              ) : m.role === "note" ? (
                "Internal note · staff only"
              ) : (
                "Support specialist"
              )}
            </span>
            <time dateTime={new Date(m.created_at * 1000).toISOString()}>
              {time(m.created_at)}
            </time>
          </div>
          <p>{m.body}</p>
          {m.citations.map((c) => (
            <details className="citation" key={c.id}>
              <summary>
                <Check size={13} /> {c.title} · v{c.version}
              </summary>
              <p>{c.passage}</p>
              <small>
                Approved source · {c.id} · lexical match {c.score}
              </small>
            </details>
          ))}
        </article>
      ))}
    </div>
  );
}
