import { FORMATS, type Format, type Source } from "./forgeData";

export type Plan = { reply: string; source?: Source; format?: Format; build?: boolean; revise?: boolean; limit?: number; skeleton?: string };
const norm = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, " ");
const FMT: [RegExp, Format][] = [[/\b(pptx?|slides?|deck|presentation|powerpoint)\b/, "pptx"], [/\b(docx?|word|document|report|letter)\b/, "docx"], [/\b(xlsx|excel|sheet|spreadsheet|table)\b/, "xlsx"], [/\bpdf\b/, "pdf"], [/\b(image|png|card|poster|picture|graphic)\b/, "png"]];

/** Reads a request with plain keyword rules. It can pick a source, a format and a size; it cannot write new content. */
export function interpret(msg: string, sources: Source[]): Plan {
  const m = norm(msg); const words = m.split(/\s+/).filter((w) => w.length > 2);
  const format = FMT.find(([r]) => r.test(m))?.[1];
  const n = m.match(/\b(\d{1,2})\s*(slides?|sections?|pages?)\b/); const limit = n ? Math.max(1, Math.min(40, Number(n[1]))) : undefined;
  const build = /\b(make|build|create|forge|generate|export|turn|convert|give|download)\b/.test(m) && !!format;
  const revise = /\b(revision|revise|highlights?|must know|important|short)\b/.test(m);
  let src: Source | undefined;
  const wantKronos = /\b(kronos|schedule|deadlines?|tasks?|timetable|calendar)\b/.test(m);
  const wantQuestions = /\b(practice|questions?|quiz|exam)\b/.test(m);
  const wantInbox = /\b(inbox|scout|sent|received)\b/.test(m);
  const wantQuill = /\b(quill|draft|letter|polished)\b/.test(m);
  const pool = sources.filter((s) => (wantKronos ? s.group === "Kronos" : wantInbox ? s.group === "Inbox" : wantQuill ? s.group === "Quill" : s.group === "Study" && (wantQuestions ? s.sub.includes("practice") : !s.sub.includes("practice"))));
  const scored = pool.map((s) => ({ s, sc: norm(s.label + " " + s.sub).split(/\s+/).filter((w) => w.length > 2 && words.includes(w)).length })).sort((a, b) => b.sc - a.sc);
  const explicit = wantKronos || wantInbox || wantQuill || wantQuestions || /\b(notes?|lectures?|study|latest|last|my)\b/.test(m);
  src = scored[0]?.sc ? scored[0].s : explicit && !/\b(on|about)\s+\S/.test(m) ? pool[0] : undefined;
  if (!src && !wantKronos && !wantInbox && !wantQuill) src = undefined;
  if (src) {
    const f = format ? FORMATS.find((x) => x.id === format)!.name.toLowerCase() : "";
    return { source: src, format, build, revise, limit, reply: `Loaded "${src.label}"${revise ? " (revision lines only)" : ""}${limit ? `, limited to ${limit} sections` : ""}.${build ? ` Building the ${f} now.` : format ? ` Format set to ${f}. Press Forge it when the outline looks right.` : " Pick a format on the right, then press Forge it."}` };
  }
  const topic = msg.match(/\b(?:on|about|for)\s+(.{3,60})$/i)?.[1]?.replace(/[.!?]+$/, "");
  if (format && topic) return { format, limit, reply: `I cannot write new content in this build, so I made an empty outline for "${topic}" with section headings for you to fill in. Tell me which source to load instead, or type the points yourself.`, skeleton: `# ${topic[0].toUpperCase()}${topic.slice(1)}\nA short subtitle\n\n## Overview\n- [add a point]\n\n## Key points\n- [add a point]\n- [add a point]\n\n## Summary\n- [add a point]` };
  if (wantKronos || wantInbox || wantQuill) return { reply: wantKronos ? "There are no dated Kronos items to load yet." : wantInbox ? "Nothing has been sent to Forge yet. Use Send to Forge in Scout or Quill." : "No Quill documents are saved yet." };
  return { format, reply: "I can pick a source, a format and a size, but I cannot write new content yet. Try: \"make a deck from my Corporate Finance notes\", \"turn the practice questions into a pdf\", \"put my Kronos schedule in a sheet\", or \"make 5 slides from the latest inbox item\"." };
}
