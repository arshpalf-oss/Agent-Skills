export type Task = "scout" | "quill" | "forge" | "study" | "kronos";
export const TASKS: { id: Task; name: string; job: string }[] = [
  { id: "scout", name: "Scout", job: "Sourced answers, fact-checks, debate prep" },
  { id: "quill", name: "Quill", job: "Rewrite, tone, voice notes" },
  { id: "forge", name: "Forge", job: "Draft and edit outlines, then build files" },
  { id: "study", name: "Study", job: "Notes and cards from a transcript" },
  { id: "kronos", name: "Kronos", job: "Understand messages into tasks" },
];
export type PId = "gemini" | "openrouter" | "groq" | "custom";
export const PIDS: PId[] = ["gemini", "openrouter", "groq", "custom"];
export type SId = "tavily" | "brave" | "wikipedia";
export type PCfg = { key: string; model: string; baseUrl: string; on: boolean };
export type Usage = { calls: number; errors: number; last: string; ms: number };
export type LogEntry = { at: string; task: Task | "test"; provider: PId | "none"; model: string; ms: number; ok: boolean; note: string };
export type AIState = {
  remember: boolean;
  providers: Record<PId, PCfg>;
  search: { order: SId[]; tavily: string; brave: string; wikipedia: boolean };
  routes: Record<Task, PId[]>;
  temp: number; maxTokens: number; grounding: boolean;
  usage: Partial<Record<PId, Usage>>; log: LogEntry[];
};
export type Msg = { role: "system" | "user" | "assistant"; content: string };
export type Req = { messages: Msg[]; json?: boolean; temp: number; max: number; signal?: AbortSignal; onToken?: (t: string) => void; grounding?: boolean };
export type Out = { text: string; sources?: { title: string; url: string }[] };
export type AIKind = "auth" | "rate" | "network" | "server" | "bad" | "none" | "abort";
export class AIError extends Error { constructor(public kind: AIKind, message: string, public status = 0) { super(message); } }
export const PNAME: Record<PId, string> = { gemini: "Google Gemini", openrouter: "OpenRouter", groq: "Groq", custom: "Custom (OpenAI-compatible)" };
