import { useSyncExternalStore } from "react";

/** Local-only storage for the Notes tab (book pages, whiteboard, diagram). */
export type Stroke = { id: string; kind: "pen" | "line" | "rect" | "ellipse"; color: string; w: number; pts: [number, number][] };
export type Sticky = { id: string; x: number; y: number; text: string; color: string };
export type BImg = { id: string; x: number; y: number; w: number; src: string };
export type Board = { id: string; name: string; strokes: Stroke[]; stickies: Sticky[]; images: BImg[] };
export type DNode = { id: string; x: number; y: number; label: string; shape: "box" | "pill" | "diamond" | "image"; src?: string };
export type DEdge = { id: string; a: string; b: string };
export type Diagram = { nodes: DNode[]; edges: DEdge[] };
export type PImg = { id: string; src: string; x: number; y: number; w: number; locked: boolean };
export type PageLink = { id: string; page: number; date: string; title: string };
export type NotesData = { pages: string[]; pageImgs: Record<string, PImg[]>; links: PageLink[]; leaf: number; boards: Board[]; boardId: string; diagram: Diagram };

const KEY = "axiom-kronos-notes-v1";
export const uid = () => Math.random().toString(36).slice(2, 9);

const START: NotesData = {
  pages: [
    "Welcome to your notebook.\n\nClick any page and just write. Turn pages with the corners or the arrows. Everything stays on this device.",
    "Ideas\n\n• ",
    "", "",
  ],
  pageImgs: {},
  links: [],
  leaf: 0,
  boardId: "b1",
  boards: [{ id: "b1", name: "Board 1", strokes: [], images: [], stickies: [{ id: "s1", x: 60, y: 50, text: "Drag me. Double-click the board to add more.", color: "#fb923c" }] }],
  diagram: {
    nodes: [
      { id: "a", x: 80, y: 60, label: "Idea", shape: "pill" },
      { id: "b", x: 300, y: 60, label: "Decide?", shape: "diamond" },
      { id: "c", x: 520, y: 20, label: "Do it", shape: "box" },
      { id: "d", x: 520, y: 140, label: "Park it", shape: "box" },
    ],
    edges: [{ id: "e1", a: "a", b: "b" }, { id: "e2", a: "b", b: "c" }, { id: "e3", a: "b", b: "d" }],
  },
};

function load(): NotesData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw) as Partial<NotesData> & { board?: Omit<Board, "id" | "name" | "images"> };
      if (Array.isArray(d.pages) && d.diagram) {
        const pages = d.pages.slice(); if (pages.length % 2) pages.push("");
        // older saves had a single `board`
        const boards: Board[] = d.boards?.length ? d.boards : [{ id: "b1", name: "Board 1", strokes: d.board?.strokes ?? [], stickies: d.board?.stickies ?? [], images: [] }];
        boards.forEach((b) => { b.images ??= []; });
        // older saves held plain image strings in a strip: float them onto the page
        const pageImgs: Record<string, PImg[]> = {};
        for (const [k, v] of Object.entries((d.pageImgs ?? {}) as Record<string, (string | PImg)[]>)) pageImgs[k] = v.map((m, i) => (typeof m === "string" ? { id: uid(), src: m, x: 0.1 + i * 0.05, y: 0.45 + i * 0.05, w: 0.6, locked: false } : m));
        return { pages, pageImgs, links: d.links ?? [], leaf: d.leaf ?? 0, boards, boardId: boards.some((b) => b.id === d.boardId) ? d.boardId! : boards[0].id, diagram: d.diagram };
      }
    }
  } catch { /* private mode or corrupt: fall through */ }
  return START;
}

export type SaveState = { state: "saved" | "saving" | "error"; at: number };

// One shared store, so the Day tab and the Notes tab see the same notebook. Autosave: 400 ms after the last change, and when the tab is hidden.
let data = load();
let status: SaveState = { state: "saved", at: Date.now() };
let timer: ReturnType<typeof setTimeout> | undefined;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
function flush() {
  clearTimeout(timer); timer = undefined;
  if ((window as unknown as { __axiomRestoring?: boolean }).__axiomRestoring) return; // a restore is replacing the data
  try { localStorage.setItem(KEY, JSON.stringify(data)); status = { state: "saved", at: Date.now() }; }
  catch { status = { state: "error", at: Date.now() }; } // quota full or storage blocked
  emit();
}
function patch(p: Partial<NotesData> | ((x: NotesData) => Partial<NotesData>)) {
  data = { ...data, ...(typeof p === "function" ? p(data) : p) };
  if (status.state !== "saving") status = { ...status, state: "saving" };
  clearTimeout(timer); timer = setTimeout(flush, 400);
  emit();
}
if (typeof window !== "undefined") {
  const h = () => { if (timer) flush(); };
  window.addEventListener("pagehide", h); document.addEventListener("visibilitychange", h);
}

export function useNotes() {
  const d = useSyncExternalStore(subscribe, () => data);
  const st = useSyncExternalStore(subscribe, () => status);
  return [d, patch, st] as const;
}

/** Add two fresh pages for a day, link the first to that date, return its page index. */
export function addDayPage(date: string, topic: string, heading: string): number {
  let at = 0;
  patch((x) => { at = x.pages.length; return { pages: [...x.pages, `${heading}\n${topic}\n\n`, ""], links: [...x.links, { id: uid(), page: at, date, title: topic || heading }] }; });
  return at;
}
/** Append notebook pages in one go. build(start) gets the index of the first new page so a contents page can point at the rest.
 *  Every page with a `link` title is linked to `date`. Returns the first new page index. */
export function addBundle(date: string, build: (start: number) => { text: string; link?: string }[]): number {
  let at = 0;
  patch((x) => {
    at = x.pages.length;
    const ps = build(at); if (ps.length % 2) ps.push({ text: "" });
    return { pages: [...x.pages, ...ps.map((q) => q.text)], links: [...x.links, ...ps.flatMap((q, i) => (q.link ? [{ id: uid(), page: at + i, date, title: q.link }] : []))] };
  });
  return at;
}
export const leafOfPage = (p: number) => (p % 2 === 0 ? p / 2 : (p + 1) / 2);
