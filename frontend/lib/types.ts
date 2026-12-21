export type User = {
  id: string;
  name: string;
  email: string;
  role: "customer" | "agent" | "supervisor" | "admin";
  customer_id: string | null;
};
export type Citation = {
  id: string;
  title: string;
  version: number;
  passage: string;
  score: number;
};
export type Message = {
  id: string;
  role: "customer" | "assistant" | "agent" | "note";
  body: string;
  citations: Citation[];
  created_at: number;
};
export type Approval = {
  id: string;
  conversation_id: string;
  order_id: string;
  amount_cents: number;
  status: string;
  reason: string | null;
  decided_at: number | null;
};
export type Order = {
  id: string;
  product: string;
  amount_cents: number;
  status: string;
  delivery?: string;
};
export type Trace = { step: string; status: string; summary: string };
export type Conversation = {
  id: string;
  subject: string;
  customer_id: string;
  customer_name: string;
  segment: string;
  channel: string;
  status: string;
  intent: string;
  priority: string;
  sentiment: string;
  created_at: number;
  updated_at: number;
  seeded: boolean;
  owner?: string;
  routing_reason?: string;
  summary?: string;
  latency_ms?: number;
  messages?: Message[];
  approval?: Approval | null;
  traces?: Trace[];
  orders?: Order[];
};
export type Metrics = {
  total: number;
  ai_resolved: number;
  human_resolved: number;
  human_queue: number;
  pending_approval: number;
  resolution_rate: number | null;
  average_response_ms: number | null;
  seeded: number;
  series: { date: string; count: number }[];
  definitions: Record<string, string>;
};
export type Customer = {
  id: string;
  name: string;
  email: string;
  segment: string;
  language: string;
  orders: Order[];
  conversations: Conversation[];
};
export type Knowledge = {
  id: string;
  title: string;
  intent: string;
  content: string;
  version: number;
  approved: boolean;
};
export type Audit = {
  id: string;
  action: string;
  actor: string;
  detail: string;
  conversation_id: string | null;
  created_at: number;
};
export type Evaluation = {
  dataset: string;
  count: number;
  intent_accuracy: number;
  agentic_pass_rate: number;
  baseline_pass_rate: number;
  duration_ms: number;
  limitations: string;
  rows: {
    message: string;
    intent: string;
    outcome: string;
    actual: string;
    baseline: string;
    passed: boolean;
    baseline_passed: boolean;
    latency_ms: number;
  }[];
};
