"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowUp,
  Headphones,
  Package,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { api, post } from "@/lib/api";
import type { Conversation, User } from "@/lib/types";
import { Badge, Brand, ErrorNotice, Loading, Messages } from "@/components/ui";
export default function ChatPage() {
  const [user, setUser] = useState<User | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<Conversation | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [initializing, setInitializing] = useState(true);
  async function start() {
    setInitializing(true);
    setError("");
    try {
      let current;
      try {
        current = await api<User>("/auth/me");
      } catch {
        current = await post<User>("/demo/customer");
      }
      setUser(current);
      setConversations(await api<Conversation[]>("/conversations"));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setInitializing(false);
    }
  }
  useEffect(() => {
    document.documentElement.dataset.theme =
      localStorage.getItem("solvemeld-theme") || "light";
    void start();
  }, []);
  useEffect(() => {
    if (!selected?.id) return;
    let alive = true;
    const id = selected.id;
    const timer = setInterval(async () => {
      try {
        const c = await api<Conversation>(`/conversations/${id}`);
        if (alive) setSelected(c);
      } catch (e) {
        if (alive) setError((e as Error).message);
      }
    }, 3000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [selected?.id]);
  async function open(id: string) {
    try {
      setSelected(await api<Conversation>(`/conversations/${id}`));
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    setBusy(true);
    setError("");
    try {
      const c = await post<Conversation>(
        selected ? `/conversations/${selected.id}/messages` : "/conversations",
        { message: draft, request_key: crypto.randomUUID() },
      );
      setSelected(c);
      setDraft("");
      setConversations(await api<Conversation[]>("/conversations"));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="customer-app">
      <header className="customer-topbar">
        <Brand />
        <Link href="/" className="text-button">
          <ArrowLeft size={15} /> Staff workspace
        </Link>
      </header>
      <main className="customer-main">
        <section className="customer-intro">
          <span className="eyebrow">GOOD SUPPORT STARTS WITH LISTENING</span>
          <h1>
            Let’s sort
            <br />
            things out.
          </h1>
          <p>
            Hi {user?.name.split(" ")[0] || "there"}. Ask about your order,
            request a refund, or reach a real person in the demo workspace.
          </p>
          <div className="customer-order-preview">
            <Package size={22} />
            <div>
              <strong>NX-1042</strong>
              <p>Arc wireless headphones</p>
              <span>Synthetic order · $129.00</span>
            </div>
          </div>
          <div className="customer-safety">
            <ShieldCheck size={20} />
            <p>
              This is a demonstration. Orders and payments are simulated. Please
              don’t enter real personal or payment information.
            </p>
          </div>
          {conversations.length > 0 && (
            <div className="customer-history">
              <h2>Your conversations</h2>
              {conversations.slice(0, 8).map((c) => (
                <button
                  className={selected?.id === c.id ? "active" : ""}
                  key={c.id}
                  onClick={() => open(c.id)}
                >
                  <span>{c.subject}</span>
                  <Badge value={c.status} />
                </button>
              ))}
            </div>
          )}
        </section>
        <section
          className="customer-chat panel"
          aria-label="Customer support chat"
        >
          <div className="customer-chat-header">
            <span className="chat-agent-icon">
              <Headphones size={22} />
            </span>
            <div>
              <h2>SolveMeld support</h2>
              <p>
                <i /> Deterministic demo assistant
              </p>
            </div>
            <button
              className="icon-button"
              aria-label="New conversation"
              onClick={() => {
                setSelected(null);
                setDraft("");
              }}
            >
              <Plus size={20} />
            </button>
          </div>
          {error && <ErrorNotice message={error} retry={start} />}{" "}
          {initializing ? (
            <Loading />
          ) : selected ? (
            <>
              <div className="customer-status">
                <Badge value={selected.status} />
                <span>History stays with your request</span>
              </div>
              <Messages messages={selected.messages || []} />
            </>
          ) : (
            <div className="chat-welcome">
              <span className="welcome-spark">
                <Sparkles size={30} />
              </span>
              <h2>How can we help?</h2>
              <p>
                Start a conversation. We’ll find the right answer—or the right
                person.
              </p>
              <div className="chat-suggestions">
                <button onClick={() => setDraft("Where is my order NX-1042?")}>
                  <Package size={18} />
                  <span>Track my order</span>
                  <ArrowUp size={15} />
                </button>
                <button
                  onClick={() =>
                    setDraft("I would like a refund for order NX-1042.")
                  }
                >
                  <RotateCcw size={18} />
                  <span>Request a refund</span>
                  <ArrowUp size={15} />
                </button>
              </div>
            </div>
          )}
          <form className="customer-composer" onSubmit={send}>
            <label htmlFor="customer-message" className="sr-only">
              Your message
            </label>
            <textarea
              id="customer-message"
              placeholder="Tell us what’s on your mind…"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={4000}
              required
              disabled={!user}
            />
            <button
              className="button primary send-chat"
              aria-label="Send message"
              disabled={busy || !draft.trim() || !user}
            >
              <ArrowUp size={20} />
            </button>
          </form>
          <p className="chat-disclosure">
            Source-based answers. Refunds always need human approval.
          </p>
        </section>
      </main>
      <footer className="customer-footer">
        POWERED BY SOLVEMELD <span>Thoughtful support, connected.</span>
      </footer>
    </div>
  );
}
