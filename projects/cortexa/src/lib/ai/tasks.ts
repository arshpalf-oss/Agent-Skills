import { ask } from "./router";
import { webSearch, type Hit } from "./search";
import { getAI } from "./store";
import { AIError } from "./types";

export function parseJson<T>(text: string): T {
  const t = text.replace(/```(?:json)?/gi, "").trim(); const a = t.search(/[[{]/); const b = Math.max(t.lastIndexOf("}"), t.lastIndexOf("]"));
  if (a < 0 || b < a) throw new AIError("bad", "The model did not return structured data.");
  try { return JSON.parse(t.slice(a, b + 1)) as T; } catch { throw new AIError("bad", "The model returned data that could not be read. Try again or pick another model."); }
}
const unfence = (t: string) => t.replace(/^```[a-z]*\n?/i, "").replace(/\n?```\s*$/, "").trim();

/* ---------------- Quill ---------------- */
const TONE_RULES: Record<string, string> = {
  formal: "Formal register: complete sentences, no contractions, no slang.",
  corporate: "Corporate register: crisp business English, active voice, professional but not stiff.",
  polite: "Polite and respectful, softened requests, courteous closing where it fits.",
  short: "As short as possible while keeping every fact. Remove filler.",
  friendly: "Warm and friendly, simple words, contractions allowed.",
  email: "A complete email. First line must be 'Subject: ...'. Then a blank line, a greeting, the body, and a sign-off.",
};
export async function aiRewrite(text: string, tone: string, o: { name?: string; to?: string }, signal?: AbortSignal) {
  const sys = `You rewrite the user's text into correct English. Keep the meaning and every fact. Never add facts, names, dates or numbers that are not in the text. If the text has Hindi or Hinglish words, translate them into English. ${TONE_RULES[tone] ?? TONE_RULES.formal}${tone === "email" ? ` ${o.to ? `Address it to ${o.to}.` : "Use a neutral greeting."} ${o.name ? `Sign off as ${o.name}.` : ""}` : ""} Output only the rewritten text, with no commentary.`;
  const r = await ask({ task: "quill", system: sys, user: text, temp: 0.3, signal });
  const out = unfence(r.text); const m = out.match(/^Subject:\s*(.+)\n+([\s\S]*)$/i);
  return { out: tone === "email" && m ? m[2].trim() : out, subject: tone === "email" && m ? m[1].trim() : undefined, ans: r };
}
export async function aiTidyVoice(text: string, signal?: AbortSignal) {
  const r = await ask({ task: "quill", system: "Clean up this spoken-word transcript: fix punctuation and capitals, remove filler words (um, uh, like, you know) and repeated words, split into short paragraphs. Do not add or change any facts. Output only the cleaned text.", user: text, temp: 0.2, signal });
  return { out: unfence(r.text), ans: r };
}

/* ---------------- Forge ---------------- */
const OUTLINE_SYNTAX = `Output ONLY an outline in this exact syntax, nothing else:
# Title (one line)
Subtitle (one line, optional)

## Section heading
- point (one idea, under 110 characters)
> speaker note (optional)
| col | col |   (table rows, optional; first row is the header)

Rules: 4 to 10 sections unless told otherwise; at most 6 points per section; no markdown other than this syntax. Do not invent statistics, quotes, dates or sources. If a fact needs checking, write [check this] after it.`;
export async function aiOutline(instruction: string, current: string, signal?: AbortSignal) {
  const has = current.trim().length > 0;
  const r = await ask({ task: "forge", system: `You are Forge, an outline writer. ${OUTLINE_SYNTAX}`, user: has ? `Current outline:\n\n${current}\n\nInstruction: ${instruction}\n\nReturn the full updated outline. If the instruction only asks to change part of it, keep everything else unchanged.` : `Write an outline for: ${instruction}`, temp: 0.5, signal });
  const out = unfence(r.text); if (!/^#\s/m.test(out) || !/^##\s/m.test(out)) throw new AIError("bad", "The model did not return an outline in the expected format. Try again.");
  return { out, ans: r };
}

/* ---------------- Study ---------------- */
export type AINotes = { title: string; subject?: string; sections: { heading: string; lines: { text: string; pri: 0 | 1 | 2 | 3 }[] }[] };
export async function aiNotes(transcript: string, subject: string, title: string, signal?: AbortSignal) {
  const sys = `You turn a lecture transcript into study notes for a BBA student. Use only what is in the transcript; do not add outside facts. Return JSON only:
{"title": string, "sections": [{"heading": string, "lines": [{"text": string, "pri": 0|1|2|3}]}]}
pri: 1 = must-know (definitions, formulas, exam-likely points), 2 = important, 3 = good to know (examples, context), 0 = supporting detail.
Write pri 1 and 2 lines as "Term: explanation" so they can become flashcards. Keep each line under 160 characters. 3 to 8 sections. If the transcript is in Hinglish, write the notes in clear English and keep Hindi terms only when they are the subject's term.
Subject: ${subject}. ${title ? `Lecture title: ${title}.` : ""}`;
  const r = await ask({ task: "study", system: sys, user: transcript.slice(0, 24000), json: true, temp: 0.2, maxTokens: 4096, signal });
  const j = parseJson<AINotes>(r.text); if (!Array.isArray(j.sections) || !j.sections.length) throw new AIError("bad", "The model returned no sections.");
  j.sections = j.sections.map((s) => ({ heading: String(s.heading ?? "Notes").slice(0, 80), lines: (s.lines ?? []).filter((l) => l && typeof l.text === "string" && l.text.trim()).map((l) => ({ text: l.text.trim().slice(0, 220), pri: ([0, 1, 2, 3].includes(Number(l.pri)) ? Number(l.pri) : 3) as 0 | 1 | 2 | 3 })) })).filter((s) => s.lines.length);
  if (!j.sections.length) throw new AIError("bad", "The notes were empty.");
  return { notes: j, ans: r };
}

/* ---------------- Kronos ---------------- */
export type AITask = { title: string; date: string | null; time?: string; kind: "assignment" | "exam" | "lecture" | "personal"; subject: string };
export async function aiTasks(text: string, today: string, subjects: string[], signal?: AbortSignal) {
  const sys = `Extract tasks, deadlines and exams from the user's message. Today is ${today} (${new Date(today + "T00:00:00").toLocaleDateString("en-US", { weekday: "long" })}). Return a JSON array only. Each item: {"title": string, "date": "YYYY-MM-DD" or null if no date is stated, "time": "HH:MM" 24h or omitted, "kind": "assignment"|"exam"|"lecture"|"personal", "subject": one of ${JSON.stringify(subjects)} or "" if none fits}. Resolve relative dates ("next Friday", "tomorrow") from today. Never invent a date that is not implied. Do not include items that are not tasks.`;
  const r = await ask({ task: "kronos", system: sys, user: text, json: true, temp: 0, signal });
  const a = parseJson<AITask[] | { tasks: AITask[] }>(r.text); const list = Array.isArray(a) ? a : a.tasks ?? [];
  return { tasks: list.filter((t) => t && typeof t.title === "string" && t.title.trim()).map((t) => ({ ...t, date: typeof t.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t.date) ? t.date : null, kind: (["assignment", "exam", "lecture", "personal"].includes(t.kind) ? t.kind : "personal") as AITask["kind"], subject: subjects.includes(t.subject) ? t.subject : "" })), ans: r };
}

/* ---------------- Scout ---------------- */
export type ScoutMode = "ask" | "fact" | "debate";
export type LiveSource = { id: number; domain: string; title: string; kind: string; cred: number; excerpt: string; stance?: "supports" | "contradicts" | "context"; url?: string };
export type LiveResult = {
  mode: ScoutMode; query: string; headline: string; blocks: { id: string; label: string; side?: "for" | "against"; parts: ({ ref: number } | string)[] }[]; sources: LiveSource[];
  verdict?: "TRUE" | "FALSE" | "MISLEADING" | "UNVERIFIED"; why?: string;
  live: { provider: string; model: string; ms: number; via: string; note: string; unsourced: boolean };
};
const domain = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u.slice(0, 40); } };
const VIA: Record<string, string> = { tavily: "Web result (Tavily)", brave: "Web result (Brave)", wikipedia: "Wikipedia", grounding: "Google Search grounding" };
function toParts(text: string, valid: Set<number>): LiveResult["blocks"][number]["parts"] {
  const out: LiveResult["blocks"][number]["parts"] = []; let last = 0; const re = /\[(\d{1,2})\]/g; let m: RegExpExecArray | null;
  while ((m = re.exec(text))) { const n = Number(m[1]); if (m.index > last) out.push(text.slice(last, m.index)); if (valid.has(n)) out.push({ ref: n }); last = m.index + m[0].length; }
  if (last < text.length) out.push(text.slice(last)); return out.length ? out : [text];
}
type Raw = { headline?: string; verdict?: string; why?: string; blocks?: { label?: string; side?: string; text?: string }[]; stances?: Record<string, string>; claim?: string };

/** Search first, then have the model answer only from those results. Without search or grounding it answers from model memory and the result is flagged as unsourced. */
export async function aiScout(mode: ScoutMode, query: string, signal?: AbortSignal): Promise<LiveResult> {
  const s = getAI(); let hits: Hit[] = []; let via = ""; const notes: string[] = [];
  const hasSearch = !!(s.search.tavily || s.search.brave || s.search.wikipedia);
  if (hasSearch) { const r = await webSearch(query, 6); hits = r.hits; via = r.via ?? ""; notes.push(...r.errors); }
  const useGround = !hits.length && s.grounding && s.routes.scout.some((id) => id === "gemini" && s.providers.gemini.on && !!s.providers.gemini.key);
  const shape = mode === "fact"
    ? `{"claim": the claim restated neutrally, "headline": short verdict sentence, "verdict": "TRUE"|"FALSE"|"MISLEADING"|"UNVERIFIED", "why": 1-2 sentences, "stances": {"<source number>": "supports"|"contradicts"|"context"}}`
    : mode === "debate" ? `{"headline": string, "blocks": [{"label": "For", "side": "for", "text": string}, {"label": "For", "side": "for", "text": string}, {"label": "Against", "side": "against", "text": string}, {"label": "Against", "side": "against", "text": string}]}`
    : `{"headline": one-sentence answer, "blocks": [{"label": "Answer", "text": string}]}`;
  const srcText = hits.map((h, i) => `[${i + 1}] ${h.title} (${domain(h.url)})\n${h.snippet}`).join("\n\n");
  const sys = hits.length
    ? `You are a careful research assistant. Answer ONLY from the numbered sources below. After every claim put its source number like [2]. If the sources do not support an answer, say so in the headline and use verdict UNVERIFIED for fact checks. Never cite a number that is not listed. Never invent sources.\nReturn JSON only in this shape: ${shape}\n\nSOURCES\n${srcText}`
    : useGround ? `You are a careful research assistant with Google Search. Answer from what the search finds. Do not use [n] markers. Return JSON only in this shape: ${shape.replace(/\[<source number>\]/g, "")}`
    : `You are a careful assistant with no search access. Answer from general knowledge only, say plainly where you are unsure, and prefer UNVERIFIED over guessing in a fact check. Do not use [n] markers. Return JSON only in this shape: ${shape}`;
  const r = await ask({ task: "scout", system: sys, user: mode === "fact" ? `Fact-check this claim: ${query}` : mode === "debate" ? `Prepare both sides of this debate question: ${query}` : query, json: true, grounding: useGround, temp: 0.2, maxTokens: 3072, signal });
  const j = parseJson<Raw>(r.text);
  let sources: LiveSource[] = hits.map((h, i) => ({ id: i + 1, domain: domain(h.url), title: h.title, kind: VIA[h.via], cred: -1, excerpt: h.snippet, url: h.url, stance: (j.stances?.[String(i + 1)] as LiveSource["stance"]) ?? undefined }));
  if (!sources.length && r.sources?.length) { sources = r.sources.slice(0, 8).map((x, i) => ({ id: i + 1, domain: domain(x.url), title: x.title, kind: VIA.grounding, cred: -1, excerpt: "", url: x.url })); via = "grounding"; }
  const valid = new Set(sources.map((x) => x.id));
  const blocks = mode === "fact"
    ? [{ id: "c1", label: "Claim", parts: [String(j.claim ?? query)] }]
    : (j.blocks ?? []).filter((b) => b.text).map((b, i) => ({ id: `b${i}`, label: String(b.label ?? "Answer"), side: b.side === "for" ? ("for" as const) : b.side === "against" ? ("against" as const) : undefined, parts: toParts(String(b.text), valid) }));
  if (!blocks.length) throw new AIError("bad", "The model returned no answer. Try again.");
  const unsourced = !sources.length; const v = String(j.verdict ?? "").toUpperCase();
  return {
    mode, query, headline: String(j.headline ?? query).slice(0, 200), blocks, sources,
    ...(mode === "fact" ? { verdict: (["TRUE", "FALSE", "MISLEADING"].includes(v) ? v : "UNVERIFIED") as LiveResult["verdict"], why: String(j.why ?? "") } : {}),
    live: { provider: r.provider, model: r.model, ms: r.ms, via, note: [unsourced ? "No search results were available, so this answer comes from the model's own knowledge and is not sourced." : "", ...notes, ...r.tried].filter(Boolean).join(" "), unsourced },
  };
}
