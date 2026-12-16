import { useSyncExternalStore } from "react";

/** A small shared inbox so tools can pass things to each other on this device. */
export type Item = { id: string; from: string; to: "quill" | "forge"; title: string; body: string; at: string; sample?: boolean; read?: boolean };
const KEY = "axiom-handoff-v1";
function load(): Item[] { try { const j = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(j) ? j : []; } catch { return []; } }
let data = load();
const subs = new Set<() => void>();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data.slice(0, 60))); } catch { /* full */ } subs.forEach((f) => f()); };
export const sendItem = (it: Omit<Item, "id" | "at">) => { data = [{ ...it, id: Math.random().toString(36).slice(2, 9), at: new Date().toISOString() }, ...data]; save(); };
export const markRead = (id: string) => { data = data.map((x) => (x.id === id ? { ...x, read: true } : x)); save(); };
export const removeItem = (id: string) => { data = data.filter((x) => x.id !== id); save(); };
export const useInbox = (to: Item["to"]) => { const all = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => data); return all.filter((x) => x.to === to); };
