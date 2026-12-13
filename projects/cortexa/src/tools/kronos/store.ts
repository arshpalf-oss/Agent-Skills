import { useEffect, useReducer } from "react";
import { seed, todayIso, type Task } from "./data";

type State = { tasks: Task[] };
export type Action =
  | { type: "toggle"; id: string }
  | { type: "patch"; id: string; patch: Partial<Task> }
  | { type: "add"; task: Task }
  | { type: "move"; id: string; date: string | null; slot?: Task["slot"] }
  | { type: "reset" };

const KEY = "axiom-kronos-v1";

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as { day: string; tasks: Task[] };
      if (s.day === todayIso() && Array.isArray(s.tasks)) return { tasks: s.tasks };
    }
  } catch { /* storage blocked: fall through to the seed */ }
  return { tasks: seed(todayIso()) };
}

function reduce(s: State, a: Action): State {
  switch (a.type) {
    case "toggle": return { tasks: s.tasks.map((t) => (t.id === a.id ? { ...t, done: !t.done } : t)) };
    case "patch": return { tasks: s.tasks.map((t) => (t.id === a.id ? { ...t, ...a.patch } : t)) };
    case "add": return { tasks: [...s.tasks, a.task] };
    case "move": return { tasks: s.tasks.map((t) => (t.id === a.id ? { ...t, date: a.date, slot: a.slot } : t)) };
    case "reset": return { tasks: seed(todayIso()) };
  }
}

export function useKronos() {
  const [state, dispatch] = useReducer(reduce, undefined, load);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify({ day: todayIso(), tasks: state.tasks })); } catch { /* storage blocked */ }
  }, [state]);
  return { tasks: state.tasks, dispatch };
}
