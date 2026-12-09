import type { World } from "../audio/SoundEngine";

/**
 * One router for the whole app: a sentence goes in, a room comes out.
 * Shared by the Observatory's capture field and the console's Capture tool.
 */
const INTENT: { world: World; kw: string[]; verb: string }[] = [
  { world: "scout", kw: ["research", "source", "verify", "fact", "claim", "market", "debate", "cite", "counter", "prove"], verb: "opens a sourcing run" },
  { world: "quill", kw: ["write", "draft", "letter", "mail", "email", "note", "rewrite", "tone", "essay", "prose"], verb: "sets a blank sheet" },
  { world: "forge", kw: ["deck", "slide", "pptx", "pdf", "docx", "xlsx", "render", "presentation", "sheet", "export"], verb: "loads the press" },
  { world: "kronos", kw: ["plan", "schedule", "remind", "task", "deadline", "slot", "time", "tomorrow", "close", "week"], verb: "opens the day plan" },
  { world: "study", kw: ["lecture", "exam", "card", "course", "assignment", "revise", "revision", "keyword", "syllabus"], verb: "pins the specimen" },
  { world: "atlas", kw: ["skill", "technique", "look", "find", "browse", "index", "catalogue", "reference"], verb: "searches the index" },
];

export type Intent = { world: World; verb: string; hits: number };

export function routeIntent(q: string): Intent | null {
  const t = q.toLowerCase();
  if (!t.trim()) return null;
  let best: Intent | null = null;
  for (const row of INTENT) {
    const hits = row.kw.filter((k) => t.includes(k)).length;
    if (hits && (!best || hits > best.hits)) best = { world: row.world, verb: row.verb, hits };
  }
  return best;
}
