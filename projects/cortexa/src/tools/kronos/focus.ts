import { useCallback, useEffect, useRef, useState } from "react";

export const FOCUS_SECONDS = 25 * 60;
/** A 25 minute focus session that survives switching tabs inside Kronos. `onDone(minutes)` fires on finish or on stop. */
export function useFocus(onDone: (mins: number) => void) {
  const [run, setRun] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const at = useRef<number | null>(null);
  const base = useRef(0);
  const cb = useRef(onDone);
  cb.current = onDone;
  const elRef = useRef(0);
  elRef.current = elapsed;

  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => {
      const e = base.current + (Date.now() - (at.current ?? Date.now())) / 1000;
      if (e >= FOCUS_SECONDS) { setRun(false); setElapsed(0); base.current = 0; cb.current(25); return; }
      setElapsed(e);
    }, 250);
    return () => clearInterval(id);
  }, [run]);

  const start = useCallback(() => { at.current = Date.now(); setRun(true); }, []);
  const pause = useCallback(() => { base.current = elRef.current; setRun(false); }, []);
  const finish = useCallback(() => {
    const m = Math.round((elRef.current / 60) * 10) / 10;
    setRun(false); setElapsed(0); base.current = 0;
    if (m >= 0.1) cb.current(m);
  }, []);
  return { run, elapsed, start, pause, finish };
}
