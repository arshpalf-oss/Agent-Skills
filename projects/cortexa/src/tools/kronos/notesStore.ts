import { useCallback, useEffect, useRef, useState } from "react";

/** Local-only storage for the Notes tab (book pages, whiteboard, diagram). */
export type Stroke = { id: string; kind: "pen" | "line" | "rect" | "ellipse"; color: string; w: number; pts: [number, number][] };
export type Sticky = { id: string; x: number; y: number; text: string; color: string };
export type BImg = { id: string; x: number; y: number; w: number; src: string };
export type Board = { id: string; name: string; strokes: Stroke[]; stickies: Sticky[]; images: BImg[] };
export type DNode = { id: string; x: number; y: number; label: string; shape: "box" | "pill" | "diamond" | "image"; src?: string };
export type DEdge = { id: string; a: string; b: string };
export type Diagram = { nodes: DNode[]; edges: DEdge[] };
export type NotesData = { pages: string[]; pageImgs: Record<string, string[]>; leaf: number; boards: Board[]; boardId: string; diagram: Diagram };

const KEY = "axiom-kronos-notes-v1";
export const uid = () => Math.random().toString(36).slice(2, 9);

const START: NotesData = {
  pages: [
    "Welcome to your notebook.\n\nClick any page and just write. Turn pages with the corners or the arrows. Everything stays on this device.",
    "Ideas\n\n• ",
    "", "",
  ],
  pageImgs: {},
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
        return { pages, pageImgs: d.pageImgs ?? {}, leaf: d.leaf ?? 0, boards, boardId: boards.some((b) => b.id === d.boardId) ? d.boardId! : boards[0].id, diagram: d.diagram };
      }
    }
  } catch { /* private mode or corrupt: fall through */ }
  return START;
}

export type SaveState = { state: "saved" | "saving" | "error"; at: number };

/** Notes data with autosave: written 400 ms after the last change, and again when the tab is hidden or the tab view closes. */
export function useNotes() {
  const [d, setD] = useState<NotesData>(load);
  const [status, setStatus] = useState<SaveState>({ state: "saved", at: Date.now() });
  const latest = useRef(d); latest.current = d;
  const dirty = useRef(false);
  const mounted = useRef(false);
  const flush = useCallback(() => {
    try { localStorage.setItem(KEY, JSON.stringify(latest.current)); dirty.current = false; setStatus({ state: "saved", at: Date.now() }); }
    catch { setStatus({ state: "error", at: Date.now() }); } // quota full or storage blocked
  }, []);
  useEffect(() => {
    if (!mounted.current) { mounted.current = true; return; }
    dirty.current = true; setStatus((s) => (s.state === "saving" ? s : { ...s, state: "saving" }));
    const t = setTimeout(flush, 400);
    return () => clearTimeout(t);
  }, [d, flush]);
  useEffect(() => {
    const h = () => { if (dirty.current) flush(); };
    window.addEventListener("pagehide", h); document.addEventListener("visibilitychange", h);
    return () => { window.removeEventListener("pagehide", h); document.removeEventListener("visibilitychange", h); h(); };
  }, [flush]);
  const patch = useCallback((p: Partial<NotesData> | ((x: NotesData) => Partial<NotesData>)) => setD((x) => ({ ...x, ...(typeof p === "function" ? p(x) : p) })), []);
  return [d, patch, status] as const;
}
