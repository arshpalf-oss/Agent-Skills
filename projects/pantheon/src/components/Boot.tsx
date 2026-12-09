import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { prefersReduced } from "../motion/tokens";

/**
 * The cold open. One second of calibration, then the shell splits and the
 * page is already moving underneath. Click or press any key to skip.
 */
export function Boot() {
  const [pct, setPct] = useState(0);
  const [open, setOpen] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (prefersReduced()) {
      setGone(true);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 760);
      setPct(Math.round(p * 100));
      if (p < 1) raf = requestAnimationFrame(tick);
      else setOpen(true);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => setGone(true), 720);
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    if (gone || prefersReduced()) return;
    const skip = () => setOpen(true);
    window.addEventListener("pointerdown", skip, { once: true });
    window.addEventListener("keydown", skip, { once: true });
    return () => {
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
    };
  }, [gone]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    if (!open && !gone) {
      root.style.overflow = "hidden";
      return () => {
        root.style.overflow = "";
      };
    }
    root.style.overflow = "";
  }, [open, gone]);

  return (
    <AnimatePresence>
      {!gone && (
        <motion.div
          className="boot"
          initial={{ opacity: 1 }}
          animate={{ opacity: open ? 1 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28 }}
          aria-hidden="true"
        >
          <motion.span
            className="boot__half boot__half--top"
            animate={{ y: open ? "-101%" : "0%" }}
            transition={{ duration: 0.72, ease: [0.76, 0, 0.24, 1] }}
          />
          <motion.span
            className="boot__half boot__half--bottom"
            animate={{ y: open ? "101%" : "0%" }}
            transition={{ duration: 0.72, ease: [0.76, 0, 0.24, 1] }}
          />
          <motion.div
            className="boot__mark"
            animate={{ opacity: open ? 0 : 1, scale: open ? 1.18 : 1 }}
            transition={{ duration: 0.3 }}
          >
            <span className="boot__sigil">◉</span>
            <span className="boot__name">PANTHEON</span>
            <span className="boot__bar">
              <i style={{ transform: `scaleX(${pct / 100})` }} />
            </span>
            <span className="boot__num">{String(pct).padStart(3, "0")}</span>
            <span className="boot__skip">click to skip</span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
