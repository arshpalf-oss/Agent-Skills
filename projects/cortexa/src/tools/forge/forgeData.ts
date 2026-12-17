import { LEVELS, practice, type Lecture } from "../study/studyData";

export type Block = { heading: string; bullets: string[]; paras: string[]; notes: string[]; table?: string[][] };
export type FDoc = { title: string; subtitle: string; blocks: Block[] };
export type Format = "pptx" | "docx" | "xlsx" | "pdf" | "png";
export const FORMATS: { id: Format; name: string; ext: string; hint: string }[] = [
  { id: "pptx", name: "Slides", ext: "pptx", hint: "PowerPoint deck" }, { id: "docx", name: "Document", ext: "docx", hint: "Word document" },
  { id: "xlsx", name: "Sheet", ext: "xlsx", hint: "Excel workbook" }, { id: "pdf", name: "PDF", ext: "pdf", hint: "Portable document" }, { id: "png", name: "Image", ext: "png", hint: "Card or poster" },
];
export const THEMES = {
  graphite: { name: "Graphite", bg: "1B1B1D", fg: "F4F4F2", acc: "FFC400", mut: "9A9A95", onAcc: "1B1B1D" },
  paper: { name: "Paper", bg: "F6F4EE", fg: "1A1A1A", acc: "2B36FF", mut: "6E6B63", onAcc: "FFFFFF" },
  blueprint: { name: "Blueprint", bg: "14306B", fg: "FFFFFF", acc: "FFD166", mut: "A9BBE3", onAcc: "14306B" },
  forest: { name: "Forest", bg: "0F2A1E", fg: "EAF5EC", acc: "7BE495", mut: "8FB5A0", onAcc: "0F2A1E" },
  sunset: { name: "Sunset", bg: "2A1230", fg: "FFF1E6", acc: "FF7A59", mut: "C9A0B8", onAcc: "2A1230" },
  mono: { name: "Mono", bg: "FFFFFF", fg: "111111", acc: "111111", mut: "6B6B6B", onAcc: "FFFFFF" },
} as const;
export type ThemeId = keyof typeof THEMES;
export const uid = () => Math.random().toString(36).slice(2, 9);

/** Outline syntax: "# Title", a plain line under it for the subtitle, "## Section", "- bullet" (or ★ ● ○), "> speaker note", "| a | b |" for tables, any other line is a paragraph. */
export function parseOutline(text: string): FDoc {
  const doc: FDoc = { title: "", subtitle: "", blocks: [] };
  let cur: Block | null = null;
  const start = (h: string): Block => { const b: Block = { heading: h, bullets: [], paras: [], notes: [], table: undefined }; doc.blocks.push(b); return b; };
  for (const raw of text.replace(/\r/g, "").split("\n")) {
    const l = raw.trim(); if (!l) continue;
    if (/^#\s/.test(l) && !doc.title) { doc.title = l.replace(/^#\s+/, ""); continue; }
    if (/^##+\s/.test(l)) { cur = start(l.replace(/^#+\s+/, "")); continue; }
    if (!doc.title) { doc.title = l.slice(0, 90); continue; }
    if (!cur) { if (!doc.subtitle && !/^([-*•★●○]|\||>)/.test(l)) { doc.subtitle = l; continue; } cur = start("Overview"); }
    if (l.startsWith(">")) cur.notes.push(l.replace(/^>\s?/, ""));
    else if (l.startsWith("|")) { if (/^\|[\s:|-]+\|?$/.test(l)) continue; (cur.table ??= []).push(l.replace(/^\||\|$/g, "").split("|").map((c) => c.trim())); }
    else if (/^([-*•]\s+|[★●○]\s*)/.test(l)) cur.bullets.push(/^[★●○]/.test(l) ? l : l.replace(/^[-*•]\s+/, ""));
    else cur.paras.push(l);
  }
  if (!doc.title) doc.title = "Untitled";
  return doc;
}
export const count = (d: FDoc) => ({ blocks: d.blocks.length, bullets: d.blocks.reduce((a, b) => a + b.bullets.length, 0), tables: d.blocks.filter((b) => b.table).length });
export const slug = (t: string) => t.replace(/[^\p{L}\p{N} _-]/gu, "").trim().replace(/\s+/g, " ").slice(0, 60) || "Forge file";

/* ---- sources ---- */
export type Source = { id: string; group: "Inbox" | "Study" | "Kronos" | "Quill"; label: string; sub: string; text: string };

export function lectureOutline(l: Lecture, revise: boolean): string {
  const out = [`# ${l.subject}: ${l.title}`, `${l.date} · Study notes${revise ? " · revision (★ ● only)" : ""}`];
  for (const s of l.sections) {
    const lines = s.lines.filter((x) => !revise || x.pri === 1 || x.pri === 2); if (!lines.length) continue;
    out.push("", `## ${s.heading}`);
    for (const x of lines) out.push(`${x.pri ? `${LEVELS[x.pri].mark} ` : "- "}${x.text}${x.origin === "web" && x.src ? ` (web: ${x.src})` : ""}`);
  }
  return out.join("\n");
}
export function practiceOutline(l: Lecture): string {
  const qs = practice(l);
  return [`# ${l.subject}: practice questions`, `From ${l.title}. Answers are in the notes.`, ...qs.flatMap((q, i) => ["", `## Question ${i + 1}`, `- ${q.q}`, `> Answer: ${q.a}`])].join("\n");
}
type KTask = { title: string; subject: string; kind: string; date: string | null; time?: string; done: boolean };
export function kronosTable(): string | null {
  try {
    const j = JSON.parse(localStorage.getItem("axiom-kronos-v1") ?? "null") as { tasks?: KTask[] } | null;
    const ts = (j?.tasks ?? []).filter((t) => t.date).sort((a, b) => (a.date! + (a.time ?? "")).localeCompare(b.date! + (b.time ?? "")));
    if (!ts.length) return null;
    return ["# Kronos schedule", `${ts.length} dated items`, "", "## Schedule", "| Date | Time | Title | Subject | Kind | Done |", ...ts.map((t) => `| ${t.date} | ${t.time ?? ""} | ${t.title.replace(/\|/g, "/")} | ${t.subject} | ${t.kind} | ${t.done ? "yes" : "no"} |`)].join("\n");
  } catch { return null; }
}
/** Turn plain prose (a Quill draft, a Scout answer) into an outline: first line = title, blank-line separated paragraphs become sections. */
export function proseOutline(title: string, body: string): string {
  const parts = body.replace(/\r/g, "").split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
  if (parts.some((p) => /^#{1,2}\s/m.test(p))) return body;
  return [`# ${title}`, ...parts.flatMap((p, i) => ["", `## ${p.split(/(?<=[.!?:])\s/)[0].slice(0, 60).replace(/[.!?:]$/, "") || `Part ${i + 1}`}`, ...(p.split("\n").length > 1 ? p.split("\n").map((x) => `- ${x.trim()}`) : p.split(/(?<=[.!?])\s+/).map((x) => `- ${x}`))])].join("\n");
}
