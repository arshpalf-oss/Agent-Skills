import { useEffect } from "react";
import { motion } from "framer-motion";
import { Aperture, ArrowUpRight, CheckCheck, Command, Link2, SquareStack, Timer } from "lucide-react";
import { CONSOLE_TOOLS, type ToolKey } from "./Console";
import { Tilt } from "./Tilt";
import { useSound } from "../hooks/useSound";

const ICON: Record<ToolKey, typeof Aperture> = {
  capture: Aperture,
  focus: Timer,
  queue: SquareStack,
  sources: Link2,
  review: CheckCheck,
  palette: Command,
};

/**
 * The console, as six objects instead of six menu rows. Each one tilts toward
 * the pointer, carries a live read-out, and opens the real tool on click —
 * or with keys 1–6 from anywhere on the page.
 */
export function ToolDeck({ onOpen }: { onOpen: (t: ToolKey) => void }) {
  const { play } = useSound();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 6) {
        const t = CONSOLE_TOOLS[n - 1];
        if (!t) return;
        play("open");
        onOpen(t.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onOpen, play]);

  return (
    <div className="deck">
      {CONSOLE_TOOLS.map((t, n) => {
        const Icon = ICON[t.id];
        return (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, delay: n * 0.055, ease: [0.22, 1, 0.36, 1] }}
          >
            <Tilt max={7} lift={12}>
              <button
                type="button"
                className={`tool tool--${t.id}`}
                onPointerEnter={() => play("hover")}
                onClick={() => { play("open"); onOpen(t.id); }}
              >
                <span className="tool__glare" aria-hidden="true" />
                <span className="tool__top">
                  <Icon size={17} strokeWidth={1.4} />
                  <b>{String(n + 1).padStart(2, "0")}</b>
                </span>
                <span className="tool__name">{t.name}</span>
                <span className="tool__line">{t.line}</span>
                <span className="tool__art" aria-hidden="true">
                  {t.id === "capture" && (
                    <>
                      <i className="t-cap t-cap--1" />
                      <i className="t-cap t-cap--2" />
                      <i className="t-cap t-cap--3" />
                    </>
                  )}
                  {t.id === "focus" && (
                    <>
                      <i className="t-ring" />
                      <i className="t-ring t-ring--2" />
                      <span className="t-digits">25:00</span>
                    </>
                  )}
                  {t.id === "queue" && <i className="t-queue" />}
                  {t.id === "sources" && (
                    <>
                      <i className="t-dot t-dot--1" />
                      <i className="t-dot t-dot--2" />
                      <i className="t-dot t-dot--3" />
                      <i className="t-line" />
                    </>
                  )}
                  {t.id === "review" && <i className="t-arc" />}
                  {t.id === "palette" && <i className="t-key">⌘K</i>}
                </span>
                <span className="tool__go">
                  open <ArrowUpRight size={12} />
                </span>
                <kbd className="tool__kbd">{n + 1}</kbd>
              </button>
            </Tilt>
          </motion.div>
        );
      })}
    </div>
  );
}
