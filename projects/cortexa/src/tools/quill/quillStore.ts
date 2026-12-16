import { useSyncExternalStore } from "react";
import type { Doc } from "./quillData";
import { uid } from "./quillData";

export type QuillState = { docs: Doc[]; draft: string; draftTitle: string; openId: string | null };
const KEY = "axiom-quill-v1";
const now = () => new Date().toISOString();
function load(): QuillState {
  try { const d = JSON.parse(localStorage.getItem(KEY) ?? "null") as QuillState | null; if (d && Array.isArray(d.docs)) return { docs: d.docs, draft: d.draft ?? "", draftTitle: d.draftTitle ?? "", openId: d.openId ?? null }; } catch { /* fresh */ }
  return { docs: [], draft: "", draftTitle: "", openId: null };
}
let data = load(); let timer: ReturnType<typeof setTimeout> | undefined;
export type Save = { state: "saved" | "saving" | "error" };
let save: Save = { state: "saved" };
const subs = new Set<() => void>(); const emit = () => subs.forEach((f) => f());
const flush = () => { timer = undefined; if ((window as unknown as { __axiomRestoring?: boolean }).__axiomRestoring) return; try { localStorage.setItem(KEY, JSON.stringify(data)); save = { state: "saved" }; } catch { save = { state: "error" }; } emit(); };
export function patchQuill(p: Partial<QuillState> | ((s: QuillState) => Partial<QuillState>)) {
  data = { ...data, ...(typeof p === "function" ? p(data) : p) }; save = { state: "saving" };
  clearTimeout(timer); timer = setTimeout(flush, 350); emit();
}
if (typeof window !== "undefined") { window.addEventListener("pagehide", () => { if (timer) flush(); }); document.addEventListener("visibilitychange", () => { if (timer) flush(); }); }
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useQuill = () => [useSyncExternalStore(sub, () => data), patchQuill, useSyncExternalStore(sub, () => save)] as const;
/** Create or update a document; returns its id. Keeps up to 20 versions, adding one only when the text has changed. */
export function saveDoc(d: { id?: string; title: string; kind: Doc["kind"]; body: string }, label = "Saved"): string {
  const id = d.id ?? uid(); let out = id;
  patchQuill((s) => {
    const ex = s.docs.find((x) => x.id === id);
    const v = ex && ex.body.trim() !== d.body.trim() ? [{ id: uid(), at: now(), label, body: ex.body }, ...ex.versions].slice(0, 20) : ex?.versions ?? [];
    const doc: Doc = { id, title: d.title.trim() || "Untitled", kind: d.kind, body: d.body, updated: now(), versions: v };
    return { docs: ex ? s.docs.map((x) => (x.id === id ? doc : x)) : [doc, ...s.docs], openId: id };
  });
  return out;
}
export const removeDoc = (id: string) => patchQuill((s) => ({ docs: s.docs.filter((d) => d.id !== id), openId: s.openId === id ? null : s.openId }));
/** Edit a document in place (autosave). No version is added; use snapshot for that. */
export const editDoc = (id: string, p: Partial<Pick<Doc, "title" | "body">>) => patchQuill((s) => ({ docs: s.docs.map((d) => (d.id === id ? { ...d, ...p, updated: now() } : d)) }));
export const snapshot = (id: string, label: string) => patchQuill((s) => ({ docs: s.docs.map((d) => (d.id === id ? { ...d, versions: [{ id: uid(), at: now(), label, body: d.body }, ...d.versions].slice(0, 20), updated: now() } : d)) }));
export const openDoc = (id: string | null) => patchQuill({ openId: id });
