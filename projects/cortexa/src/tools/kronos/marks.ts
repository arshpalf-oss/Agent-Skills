import { useEffect, useReducer } from "react";
import { addDays, todayIso } from "./data";
import type { PieceType } from "./pieces";

export type Mark = { piece: PieceType; text: string; at: string };
type State = Record<string, Mark>;
type Action = { type: "set"; date: string; mark: Mark } | { type: "del"; date: string };
const KEY = "axiom-kronos-marks-v1";

function seed(): State {
  const t = todayIso();
  const at = new Date().toISOString();
  return {
    [addDays(t, 2)]: { piece: "knight", text: "Rehearse the OB presentation once out loud before 2 pm.", at },
    [addDays(t, 4)]: { piece: "king", text: "Accounting mid-term. Ledgers first, then depreciation, then the past paper.", at },
    [addDays(t, -3)]: { piece: "pawn", text: "Library card renewed. Ask for the Law casebook.", at },
  };
}
const load = (): State => { try { const r = localStorage.getItem(KEY); if (r) return JSON.parse(r) as State; } catch { /* blocked */ } return seed(); };
const reduce = (s: State, a: Action): State => {
  if (a.type === "set") return { ...s, [a.date]: a.mark };
  const { [a.date]: _gone, ...rest } = s; void _gone; return rest;
};
export function useMarks() {
  const [marks, dispatch] = useReducer(reduce, undefined, load);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(marks)); } catch { /* blocked */ } }, [marks]);
  return {
    marks,
    set: (date: string, piece: PieceType, text: string) => dispatch({ type: "set", date, mark: { piece, text, at: new Date().toISOString() } }),
    del: (date: string) => dispatch({ type: "del", date }),
  };
}
