import { useCallback, useEffect, useState } from "react";
import { addDays, daysBetween, longDate, type Task } from "./data";
import type { Mark } from "./marks";
import { PIECES } from "./pieces";
import type { VItem } from "./vaultStore";

export type NType = "date" | "task" | "event" | "note" | "link" | "mark";
export type FNode = { id: string; type: NType; label: string; sub?: string; x: number; y: number; z: number; date?: string; taskId?: string };
export type FEdge = { id: string; a: string; b: string; custom?: boolean; spine?: boolean };
export type Graph = { nodes: FNode[]; edges: FEdge[] };

export const TYPE_META: Record<NType, { label: string; color: string; z: number }> = {
  date: { label: "Dates", color: "#fafafa", z: 0 },
  task: { label: "Tasks", color: "#f97316", z: 0.35 },
  event: { label: "Events", color: "#7dd3fc", z: 0.7 },
  note: { label: "Notes", color: "#6ee7b7", z: -0.45 },
  link: { label: "Links", color: "#c4b5fd", z: 1.05 },
  mark: { label: "Bookmarks", color: "#fbbf24", z: -0.8 },
};
export const DX = 230, DY = 88;
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
export const edgeId = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** Everything Kronos knows, as a graph: a spine of dates, with tasks and events hanging above and notes, links and bookmarks below. */
export function buildGraph(today: string, tasks: Task[], vault: Record<string, VItem[]>, marks: Record<string, Mark>, custom: string[]): Graph {
  const inRange = (d: string) => { const n = daysBetween(today, d); return n >= -4 && n <= 16; };
  const set = new Set<string>([today]);
  tasks.forEach((t) => t.date && inRange(t.date) && set.add(t.date));
  Object.entries(vault).forEach(([d, v]) => v.length && inRange(d) && set.add(d));
  Object.keys(marks).forEach((d) => inRange(d) && set.add(d));
  const dates = [...set].sort().slice(0, 14);
  const nodes: FNode[] = [], edges: FEdge[] = [];
  const add = (n: Omit<FNode, "z">, e?: string) => { nodes.push({ ...n, z: TYPE_META[n.type].z * 100 }); if (e) edges.push({ id: edgeId(e, n.id), a: e, b: n.id }); };
  dates.forEach((d, i) => {
    const x = i * DX, did = `d:${d}`;
    add({ id: did, type: "date", label: longDate(d).replace(/^\w+ /, ""), sub: d === today ? "Today" : longDate(d).split(" ")[0], x, y: 0, date: d });
    if (i) edges.push({ id: edgeId(`d:${dates[i - 1]}`, did), a: `d:${dates[i - 1]}`, b: did, spine: true });
    let up = 0, down = 0;
    tasks.filter((t) => t.date === d).sort((a, b) => (a.time ?? "").localeCompare(b.time ?? "")).forEach((t) => {
      const type = t.kind === "exam" || t.kind === "lecture" ? "event" : "task";
      up++; add({ id: `t:${t.id}`, type, label: clip(t.title, 46), sub: `${t.subject}${t.time ? " · " + t.time : ""}${t.done ? " · done" : ""}`, x, y: -up * DY, date: d, taskId: t.id }, did);
      t.links.forEach((l, k) => { up++; add({ id: `l:${t.id}:${k}`, type: "link", label: clip(l.label, 40), sub: `${l.tool[0].toUpperCase()}${l.tool.slice(1)} hand-off`, x, y: -up * DY, date: d, taskId: t.id }, `t:${t.id}`); });
    });
    (vault[d] ?? []).forEach((v) => {
      down++;
      add({ id: `v:${v.id}`, type: v.kind === "link" ? "link" : "note", label: clip(v.meta || v.text, 46), sub: v.kind === "link" ? "Saved link" : v.kind === "file" ? "File" : v.kind === "idea" ? "Idea" : "Note", x, y: down * DY, date: d }, did);
    });
    if (marks[d]) { down++; add({ id: `m:${d}`, type: "mark", label: clip(marks[d].text, 46), sub: `${PIECES.find((p) => p.id === marks[d].piece)?.label} · ${PIECES.find((p) => p.id === marks[d].piece)?.meaning}`, x, y: down * DY, date: d }, did); }
  });
  const have = new Set(nodes.map((n) => n.id));
  custom.forEach((c) => { const [a, b] = c.split("|"); if (have.has(a) && have.has(b) && !edges.some((e) => e.id === c)) edges.push({ id: c, a, b, custom: true }); });
  return { nodes, edges };
}
export const nextDay = addDays;

const KEY = "axiom-kronos-flow-v1";
/** Connections the user draws by hand. Kept in this browser only. */
export function useCustomEdges() {
  const [custom, setCustom] = useState<string[]>(() => { try { const r = localStorage.getItem(KEY); if (r) return JSON.parse(r) as string[]; } catch { /* blocked */ } return []; });
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(custom)); } catch { /* blocked */ } }, [custom]);
  const toggle = useCallback((a: string, b: string) => { if (a === b) return; const id = edgeId(a, b); setCustom((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id])); }, []);
  return { custom, toggle };
}
