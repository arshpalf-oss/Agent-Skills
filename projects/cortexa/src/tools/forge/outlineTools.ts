import type { FDoc } from "./forgeData";
const split = (text: string) => { const lines = text.split("\n"); const idx: number[] = []; lines.forEach((l, i) => { if (/^##\s/.test(l)) idx.push(i); }); const head = lines.slice(0, idx[0] ?? lines.length); const chunks = idx.map((s, k) => lines.slice(s, idx[k + 1] ?? lines.length)); return { head, chunks }; };
const join = (head: string[], chunks: string[][]) => [...head, ...chunks.flat()].join("\n");
export const sectionTitles = (text: string) => split(text).chunks.map((c) => c[0].replace(/^##\s+/, ""));
export function moveSection(text: string, i: number, d: -1 | 1) { const { head, chunks } = split(text); const j = i + d; if (j < 0 || j >= chunks.length) return text; [chunks[i], chunks[j]] = [chunks[j], chunks[i]]; return join(head, chunks); }
export function removeSection(text: string, i: number) { const { head, chunks } = split(text); chunks.splice(i, 1); return join(head, chunks); }
export function duplicateSection(text: string, i: number) { const { head, chunks } = split(text); chunks.splice(i + 1, 0, [chunks[i][0] + " (copy)", ...chunks[i].slice(1)]); return join(head, chunks); }
export function addSection(text: string) { return text.replace(/\s*$/, "") + "\n\n## New section\n- [add a point]"; }
export function numberSections(text: string) { const { head, chunks } = split(text); const on = chunks.every((c) => /^##\s+\d+\.\s/.test(c[0])); return join(head, chunks.map((c, k) => [on ? c[0].replace(/^##\s+\d+\.\s+/, "## ") : `## ${k + 1}. ${c[0].replace(/^##\s+(\d+\.\s+)?/, "")}`, ...c.slice(1)])); }
export const words = (d: FDoc) => [d.title, d.subtitle, ...d.blocks.flatMap((b) => [b.heading, ...b.bullets, ...b.paras, ...b.notes])].join(" ").split(/\s+/).filter(Boolean).length;
export const stats = (d: FDoc) => { const w = words(d); return { words: w, talk: Math.max(1, Math.round(w / 130)), slides: d.blocks.reduce((a, b) => a + Math.max(1, Math.ceil(b.bullets.length / 6)), 1) }; };
/** Plain checks: nothing here judges quality, it only counts and looks for placeholders. */
export function lint(d: FDoc): string[] {
  const w: string[] = []; if (!d.title || d.title === "Untitled") w.push("No title line. Start with # Your title.");
  d.blocks.forEach((b) => {
    if (!b.bullets.length && !b.paras.length && !b.table) w.push(`"${b.heading}" has no content.`);
    if (b.bullets.length > 8) w.push(`"${b.heading}" has ${b.bullets.length} points and will split over ${Math.ceil(b.bullets.length / 6)} slides.`);
    const long = b.bullets.filter((x) => x.length > 120).length; if (long) w.push(`"${b.heading}": ${long} point${long > 1 ? "s are" : " is"} over 120 characters.`);
  });
  const ph = [d.title, d.subtitle, ...d.blocks.flatMap((b) => [...b.bullets, ...b.paras, ...(b.table ?? []).flat()])].filter((x) => /\[[^\]]+\]/.test(x)).length; if (ph) w.push(`${ph} line${ph > 1 ? "s" : ""} still hold [placeholders].`);
  return w;
}
