import { useEffect, useReducer } from "react";
import { addDays, todayIso, uid } from "./data";

export type VKind = "note" | "link" | "file" | "idea";
export type VItem = { id: string; kind: VKind; text: string; meta?: string; at: string };
type State = Record<string, VItem[]>;
type Action = { type: "add"; date: string; item: VItem } | { type: "del"; date: string; id: string };
const KEY = "axiom-kronos-vault-v1";

const now = () => new Date().toISOString();
function seed(): State {
  const t = todayIso();
  return {
    [t]: [
      { id: uid(), kind: "note", text: "Ask sir about the word limit on the Law assignment.", at: now() },
      { id: uid(), kind: "link", text: "https://www.investopedia.com/terms/c/contract.asp", meta: "Contract basics (sample link)", at: now() },
      { id: uid(), kind: "idea", text: "Compare borrow vs issue shares using one real company.", at: now() },
    ],
    [addDays(t, 4)]: [{ id: uid(), kind: "note", text: "Bring calculator and the ledger formats sheet.", at: now() }],
  };
}
function load(): State {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw) as State; } catch { /* storage blocked */ }
  return seed();
}
function reduce(s: State, a: Action): State {
  if (a.type === "add") return { ...s, [a.date]: [a.item, ...(s[a.date] ?? [])] };
  return { ...s, [a.date]: (s[a.date] ?? []).filter((i) => i.id !== a.id) };
}
export function useVault() {
  const [vault, dispatch] = useReducer(reduce, undefined, load);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(vault)); } catch { /* storage blocked */ } }, [vault]);
  return {
    vault,
    add: (date: string, kind: VKind, text: string, meta?: string) => dispatch({ type: "add", date, item: { id: uid(), kind, text, meta, at: now() } }),
    del: (date: string, id: string) => dispatch({ type: "del", date, id }),
  };
}
