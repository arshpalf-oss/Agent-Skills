import { LEVELS, type Lecture } from "./studyData";
import { cardsOf } from "./Cards";

const mk = (p: number) => (p === 0 ? "-" : LEVELS[p as 1 | 2 | 3].mark);
export function toMarkdown(l: Lecture): string {
  const out = [`# ${l.subject}: ${l.title}`, `${l.date}${l.sample ? " (sample lecture, hand-written)" : ""}`, "", "Key: ★ must-know, ● important, ○ good to know", "", "## Contents", ...l.sections.map((s, i) => `${i + 1}. ${s.heading}`), ""];
  for (const s of l.sections) { out.push(`## ${s.heading}`, ""); for (const x of s.lines) out.push(`- ${mk(x.pri)} ${x.text}${x.origin === "web" && x.src ? ` (web: ${x.src})` : ""}`); out.push(""); }
  return out.join("\n");
}
/** Two-column CSV (front, back) that Anki and most flashcard apps can import. */
export function toCardsCsv(l: Lecture): string {
  const q = (t: string) => `"${t.replace(/"/g, '""')}"`;
  return cardsOf(l, 2).map((c) => `${q(c.front)},${q(c.back)}`).join("\n");
}
export function download(name: string, text: string, type: string) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name.replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || "notes"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
