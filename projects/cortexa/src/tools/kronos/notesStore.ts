import { useCallback, useEffect, useState } from "react";

/** Local-only storage for the Notes tab (book pages, whiteboard, diagram). */
export type Stroke = { id: string; kind: "pen" | "line" | "rect" | "ellipse"; color: string; w: number; pts: [number, number][] };
export type Sticky = { id: string; x: number; y: number; text: string; color: string };
export type Board = { strokes: Stroke[]; stickies: Sticky[] };
export type DNode = { id: string; x: number; y: number; label: string; shape: "box" | "pill" | "diamond" };
export type DEdge = { id: string; a: string; b: string };
export type Diagram = { nodes: DNode[]; edges: DEdge[] };
export type NotesData = { pages: string[]; leaf: number; board: Board; diagram: Diagram };

const KEY = "axiom-kronos-notes-v1";
export const uid = () => Math.random().toString(36).slice(2, 9);

const START: NotesData = {
  pages: [
    "Welcome to your notebook.\n\nClick any page and just write. Turn pages with the corners or the arrows. Everything stays on this device.",
    "Ideas\n\n• ",
    "", "",
  ],
  leaf: 0,
  board: { strokes: [], stickies: [{ id: "s1", x: 60, y: 50, text: "Drag me. Double-click the board to add more.", color: "#fb923c" }] },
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
      const d = JSON.parse(raw) as NotesData;
      if (Array.isArray(d.pages) && d.board && d.diagram) { if (d.pages.length % 2) d.pages.push(""); return d; }
    }
  } catch { /* private mode or corrupt: fall through */ }
  return START;
}

export function useNotes() {
  const [d, setD] = useState<NotesData>(load);
  useEffect(() => { const t = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* full or blocked */ } }, 250); return () => clearTimeout(t); }, [d]);
  const patch = useCallback((p: Partial<NotesData> | ((x: NotesData) => Partial<NotesData>)) => setD((x) => ({ ...x, ...(typeof p === "function" ? p(x) : p) })), []);
  return [d, patch] as const;
}
