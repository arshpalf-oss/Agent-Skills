import { SUBJECTS, addDays, type Kind, type Task } from "./data";
import type { Mark } from "./marks";
import type { VItem } from "./vaultStore";

/** One finished piece of work: a task done, with minutes of focus on it. */
export type Entry = { date: string; subject: string; kind: Kind; mins: number; done: boolean; sample: boolean };
export type Metric = "done" | "focus" | "all";
export const WEEKS = 30;

function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Share of sample work finished per subject, so the tree map colours differ. */
const DONE_RATE = [0.92, 0.55, 0.78, 0.34, 0.86, 0.62, 0.7];
const KINDS: Kind[] = ["lecture", "assignment", "personal", "lecture", "exam"];

/** Made-up history for the 30 weeks before today so the charts have something to show. Same output every time. Real tasks are added on top. */
export function sampleHistory(today: string): Entry[] {
  const r = rng(20261214);
  const out: Entry[] = [];
  for (let back = WEEKS * 7; back >= 3; back--) {
    const date = addDays(today, -back);
    const wd = (new Date(date + "T00:00:00").getDay() + 6) % 7;
    const busy = (back % 41 < 6) ? 0.15 : wd >= 5 ? 0.35 : 0.68; // exam weeks and weekends shift the pattern
    if (r() > busy) continue;
    const n = 1 + Math.floor(r() * (wd >= 5 ? 2 : 4));
    for (let i = 0; i < n; i++) {
      const si = Math.floor(Math.pow(r(), 1.3) * SUBJECTS.length);
      const kind = KINDS[Math.floor(r() * KINDS.length)];
      const rate = Math.min(1, Math.max(0.05, DONE_RATE[si % DONE_RATE.length] + (kind === "exam" ? -0.25 : kind === "lecture" ? 0.12 : 0)));
      out.push({ date, subject: SUBJECTS[si], kind, mins: 15 + Math.round(r() * 7) * 10, done: r() < rate, sample: true });
    }
  }
  return out;
}

export type DayStat = { date: string; done: number; mins: number; extra: number };
export function dayStats(entries: Entry[], tasks: Task[], vault: Record<string, VItem[]>, marks: Record<string, Mark>) {
  const m = new Map<string, DayStat>();
  const get = (d: string) => { let s = m.get(d); if (!s) { s = { date: d, done: 0, mins: 0, extra: 0 }; m.set(d, s); } return s; };
  entries.forEach((e) => { if (!e.done) return; const s = get(e.date); s.done++; s.mins += e.mins; });
  tasks.forEach((t) => {
    if (t.date && t.done) get(t.date).done++;
    t.sessions.forEach((x) => { get(x.at.slice(0, 10)).mins += x.mins; });
  });
  Object.entries(vault).forEach(([d, items]) => { if (items.length) get(d).extra += items.length; });
  Object.keys(marks).forEach((d) => { get(d).extra += 1; });
  return m;
}
export const valueOf = (s: DayStat | undefined, metric: Metric) => !s ? 0 : metric === "done" ? s.done : metric === "focus" ? s.mins : s.done + s.extra;

export function streaks(days: Map<string, DayStat>, today: string, metric: Metric) {
  let best = 0, run = 0, cur = 0;
  for (let b = WEEKS * 7; b >= 0; b--) {
    const on = valueOf(days.get(addDays(today, -b)), metric) > 0;
    run = on ? run + 1 : 0;
    best = Math.max(best, run);
    if (b === 0) cur = run;
  }
  return { cur, best };
}

/** Subject -> kind breakdown for the tree map. Value is minutes or task count; `rate` is the share of tasks finished. */
export type Node = { id: string; label: string; value: number; rate: number; children?: Node[] };
export function treeData(entries: Entry[], tasks: Task[], by: "mins" | "count"): Node[] {
  const subj = new Map<string, Map<Kind, { v: number; done: number; all: number }>>();
  const cell = (s: string, k: Kind) => {
    let m = subj.get(s); if (!m) { m = new Map(); subj.set(s, m); }
    let c = m.get(k); if (!c) { c = { v: 0, done: 0, all: 0 }; m.set(k, c); }
    return c;
  };
  entries.forEach((e) => { const c = cell(e.subject, e.kind); c.v += by === "mins" ? e.mins : 1; if (e.done) c.done++; c.all++; });
  tasks.forEach((t) => {
    const c = cell(t.subject, t.kind);
    c.all++; if (t.done) c.done++;
    c.v += by === "mins" ? t.sessions.reduce((a, x) => a + x.mins, 0) + (t.done ? 30 : 10) : 1;
  });
  return [...subj.entries()].map(([s, kinds]) => {
    const ch = [...kinds.entries()].map(([k, c]) => ({ id: `${s}/${k}`, label: k, value: c.v, rate: c.all ? c.done / c.all : 0 }));
    const value = ch.reduce((a, c) => a + c.value, 0);
    const rate = ch.reduce((a, c) => a + c.rate * c.value, 0) / (value || 1);
    return { id: s, label: s, value, rate, children: ch };
  }).filter((n) => n.value > 0).sort((a, b) => b.value - a.value);
}

/** Squarified tree map layout inside a 100 x 100 box. */
export type Box<T> = { item: T; x: number; y: number; w: number; h: number };
export function squarify<T extends { value: number }>(items: T[], W = 100, H = 100): Box<T>[] {
  const total = items.reduce((a, i) => a + i.value, 0) || 1;
  const scaled = items.map((i) => ({ item: i, a: (i.value / total) * W * H })).sort((a, b) => b.a - a.a);
  const out: Box<T>[] = [];
  let x = 0, y = 0, w = W, h = H;
  const worst = (row: typeof scaled, side: number) => {
    const s = row.reduce((a, r) => a + r.a, 0);
    const mx = Math.max(...row.map((r) => r.a)), mn = Math.min(...row.map((r) => r.a));
    return Math.max((side * side * mx) / (s * s), (s * s) / (side * side * mn));
  };
  let row: typeof scaled = [];
  const flush = () => {
    const s = row.reduce((a, r) => a + r.a, 0);
    if (w >= h) { const rw = s / h; let cy = y; row.forEach((r) => { const rh = r.a / rw; out.push({ item: r.item, x, y: cy, w: rw, h: rh }); cy += rh; }); x += rw; w -= rw; }
    else { const rh = s / w; let cx = x; row.forEach((r) => { const rw = r.a / rh; out.push({ item: r.item, x: cx, y, w: rw, h: rh }); cx += rw; }); y += rh; h -= rh; }
    row = [];
  };
  scaled.forEach((it) => {
    const side = Math.min(w, h);
    if (row.length && worst([...row, it], side) > worst(row, side)) flush();
    row.push(it);
  });
  if (row.length) flush();
  return out;
}
