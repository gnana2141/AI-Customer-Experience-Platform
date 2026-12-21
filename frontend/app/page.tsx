"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Bot,
  ChevronDown,
  GitBranch,
  Inbox as InboxIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Users,
  Workflow,
} from "lucide-react";
import { api, ApiError, initials, post } from "@/lib/api";
import type { Conversation, Metrics, User } from "@/lib/types";
import { Brand, ErrorNotice, Loading } from "@/components/ui";
import { Login } from "@/components/login";
import { Overview } from "@/components/overview";
import { Inbox } from "@/components/inbox";
import { SupportingView } from "@/components/views";
const navigation = [
  {
    title: "WORKSPACE",
    items: [
      ["Overview", LayoutDashboard],
      ["Unified Inbox", InboxIcon],
      ["AI Agents", Bot],
      ["Customer 360", Users],
      ["Workflows", Workflow],
    ],
  },
  {
    title: "INTELLIGENCE",
    items: [
      ["Knowledge Base", BookOpen],
      ["Routing Rules", GitBranch],
      ["Analytics", Activity],
      ["AI Evaluation", SlidersHorizontal],
      ["Audit Logs", ShieldCheck],
    ],
  },
] as const;
export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [view, setView] = useState("Overview");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [days, setDays] = useState(7);
  const [includeSeeded, setIncludeSeeded] = useState(true);
  const [error, setError] = useState("");
  const [dark, setDark] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  useEffect(() => {
    api<User>("/auth/me")
      .then(setUser)
      .catch((e) => {
        if (!(e instanceof ApiError && e.status === 401)) setError(e.message);
      })
      .finally(() => setChecking(false));
    setDark(localStorage.getItem("solvemeld-theme") === "dark");
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.setItem("solvemeld-theme", dark ? "dark" : "light");
  }, [dark]);
  const refresh = useCallback(async () => {
    if (!user || user.role === "customer") return;
    try {
      const [c, m] = await Promise.all([
        api<Conversation[]>("/conversations"),
        api<Metrics>(`/metrics?days=${days}&include_seeded=${includeSeeded}`),
      ]);
      setConversations(c);
      setMetrics(m);
      setError("");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setUser(null);
      else setError((e as Error).message);
    }
  }, [user, days, includeSeeded]);
  useEffect(() => {
    void refresh();
    const timer = setInterval(refresh, 5000);
    return () => clearInterval(timer);
  }, [refresh]);
  const navigate = (next: string) => {
    setView(next);
    setMobileOpen(false);
    setSearch("");
  };
  const openInbox = (id?: string) => {
    setSelectedId(id || null);
    navigate("Unified Inbox");
  };
  async function logout() {
    try {
      await post("/auth/logout");
      setUser(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  if (checking) return <Loading />;
  if (!user)
    return (
      <>
        <Login onLogin={setUser} />
        {error && <ErrorNotice message={error} />}
      </>
    );
  if (user.role === "customer")
    return (
      <main className="empty">
        <h1>Customer chat is ready</h1>
        <a href="/chat" className="button primary">
          Open customer chat
        </a>
        <button onClick={logout} className="button secondary">
          Sign out
        </button>
      </main>
    );
  const matches = search
    ? conversations
        .filter((c) =>
          `${c.customer_name} ${c.subject}`
            .toLowerCase()
            .includes(search.toLowerCase()),
        )
        .slice(0, 5)
    : [];
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <aside className={`sidebar ${mobileOpen ? "mobile-open" : ""}`}>
        <Link href="/" aria-label="SolveMeld overview">
          <Brand />
        </Link>
        <button
          className="workspace-switch"
          onClick={() => navigate("Settings")}
        >
          <span className="workspace-monogram">S</span>
          <span>
            <strong>Retail workspace</strong>
            <small>Synthetic demo</small>
          </span>
          <ChevronDown size={15} />
        </button>
        <nav aria-label="Main navigation">
          {navigation.map((group) => (
            <div className="nav-group" key={group.title}>
              <p>{group.title}</p>
              {group.items.map(([name, Icon]) => (
                <button
                  key={name}
                  className={`nav-item ${view === name ? "active" : ""}`}
                  aria-current={view === name ? "page" : undefined}
                  onClick={() => navigate(name)}
                >
                  <Icon size={18} />
                  <span>{name}</span>
                  {name === "Unified Inbox" && (
                    <b>
                      {
                        conversations.filter((c) =>
                          ["human_queue", "pending_approval"].includes(
                            c.status,
                          ),
                        ).length
                      }
                    </b>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="demo-card">
            <span>
              <i /> DEMO ENVIRONMENT
            </span>
            <p>
              Real workflows.
              <br />
              Synthetic customer data.
            </p>
            <a href="/chat" target="_blank" rel="noreferrer">
              Open customer chat <ArrowUpRight size={14} />
            </a>
          </div>
          <button
            className={`nav-item ${view === "Settings" ? "active" : ""}`}
            onClick={() => navigate("Settings")}
          >
            <Settings size={18} /> Settings
          </button>
          <div className="sidebar-user">
            <span className="avatar">{initials(user.name)}</span>
            <div>
              <strong>{user.name}</strong>
              <small>{user.role}</small>
            </div>
            <button aria-label="Sign out" onClick={logout}>
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      {mobileOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="mobile-menu icon-button"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={20} />
            </button>
            <PanelLeftClose className="desktop-only" size={17} />
            <span className="desktop-only">Workspace</span>
            <span className="breadcrumb-slash">/</span>
            <strong>{view}</strong>
          </div>
          <div className="topbar-right">
            <div className="global-search">
              <Search size={15} />
              <input
                aria-label="Search workspace conversations"
                placeholder="Find a conversation…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <div className="search-results">
                  {matches.length ? (
                    matches.map((c) => (
                      <button key={c.id} onClick={() => openInbox(c.id)}>
                        <strong>{c.customer_name}</strong>
                        <span>{c.subject}</span>
                      </button>
                    ))
                  ) : (
                    <p>No matching conversations.</p>
                  )}
                </div>
              )}
            </div>
            <span className="environment-label">
              <i /> Demo mode
            </span>
            <button
              className="icon-button"
              aria-label={dark ? "Use light theme" : "Use dark theme"}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <span className="avatar small topbar-avatar">
              {initials(user.name)}
            </span>
          </div>
        </header>
        <main
          id="main"
          className={`main-content ${view === "Unified Inbox" ? "inbox-content" : ""}`}
        >
          {error && <ErrorNotice message={error} retry={refresh} />}{" "}
          {view === "Overview" || view === "Analytics" ? (
            metrics ? (
              <>
                {view === "Analytics" && (
                  <div className="info-strip">
                    Analytics uses the same live event-derived metrics as
                    Overview. Response timing excludes network and human wait
                    time; CSAT and cost-per-resolution are not yet collected.
                  </div>
                )}
                <Overview
                  metrics={metrics}
                  conversations={conversations}
                  user={user}
                  openInbox={openInbox}
                  openEvaluation={() => navigate("AI Evaluation")}
                  days={days}
                  setDays={setDays}
                  includeSeeded={includeSeeded}
                  setIncludeSeeded={setIncludeSeeded}
                />
              </>
            ) : (
              <Loading />
            )
          ) : view === "Unified Inbox" ? (
            <Inbox
              key={selectedId || "inbox"}
              conversations={conversations}
              initialId={selectedId}
              user={user}
              refresh={refresh}
            />
          ) : (
            <SupportingView
              key={view}
              view={view}
              conversations={conversations}
              openInbox={openInbox}
              user={user}
            />
          )}
        </main>
      </div>
    </div>
  );
}
