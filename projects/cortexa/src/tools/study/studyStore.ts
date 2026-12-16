import { useSyncExternalStore } from "react";
import { isoOf, sampleLecture, type Lecture, type Pri, type Sent } from "./studyData";

export type Card = { due: string; box: number };
export type Bundle = { at: string; page: number };
export type StudyState = { lectures: Lecture[]; prefs: Record<string, Pri>; sent: Sent[]; cards: Record<string, Card>; bundles: Record<string, Bundle> };
const KEY = "axiom-study-v1";

function load(): StudyState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const d = JSON.parse(raw) as StudyState; if (Array.isArray(d.lectures)) return { lectures: d.lectures, prefs: d.prefs ?? {}, sent: d.sent ?? [], cards: d.cards ?? {}, bundles: d.bundles ?? {} }; }
  } catch { /* corrupt or blocked */ }
  return { lectures: [sampleLecture(isoOf(new Date()))], prefs: {}, sent: [], cards: {}, bundles: {} };
}

let data = load();
let timer: ReturnType<typeof setTimeout> | undefined;
const subs = new Set<() => void>();
const flush = () => { timer = undefined; if ((window as unknown as { __axiomRestoring?: boolean }).__axiomRestoring) return; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* full */ } };
export function patchStudy(p: Partial<StudyState> | ((s: StudyState) => Partial<StudyState>)) {
  data = { ...data, ...(typeof p === "function" ? p(data) : p) };
  clearTimeout(timer); timer = setTimeout(flush, 300);
  subs.forEach((f) => f());
}
if (typeof window !== "undefined") { window.addEventListener("pagehide", () => { if (timer) flush(); }); document.addEventListener("visibilitychange", () => { if (timer) flush(); }); }
export const useStudy = () => [useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => data), patchStudy] as const;
export const upsertLecture = (l: Lecture) => patchStudy((s) => ({ lectures: s.lectures.some((x) => x.id === l.id) ? s.lectures.map((x) => (x.id === l.id ? l : x)) : [l, ...s.lectures] }));
