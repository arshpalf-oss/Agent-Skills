import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CornerDownLeft, Search } from "lucide-react";
import { WORLDS } from "../lib/worlds";
import { TOOL_ICONS } from "./icons";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";

type Cmd = { id: string; label: string; hint: string; glyph: string; color: string; run: () => void };

const GLYPH: Record<string, string> = {
  home: "home", scout: "radar", quill: "pen", forge: "layers",
  kronos: "clock", study: "book", atlas: "grid",
};

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate();
  const { play } = useSound();
  const { push } = useToasts();
  const [q, setQ] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) { setQ(""); setCursor(0); window.setTimeout(() => inputRef.current?.focus(), 40); }
  }, [open]);

  const commands: Cmd[] = useMemo(() => {
    const navs = WORLDS.map((w) => ({
      id: `go-${w.id}`,
      label: `Open ${w.name}`,
      hint: w.kicker,
      glyph: GLYPH[w.id],
      color: w.portalInk === "#2c241b" || w.portalInk === "#22301f" ? "#d8b878" : w.portalInk,
      run: () => { nav(w.route); push(`${w.name} · ${w.kicker}`, w.portalInk); },
    }));
    return [
      ...navs,
      { id: "c1", label: "Fact-check a claim", hint: "scout · entailment pass", glyph: "radar", color: "#8ff0ff", run: () => { nav("/scout"); push("Scout armed · paste the claim", "#8ff0ff"); } },
      { id: "c2", label: "Start lecture capture", hint: "study desk · keyword ticker", glyph: "book", color: "#4f6b3a", run: () => { nav("/study"); push("Ticker armed · stamp keywords", "#4f6b3a"); } },
      { id: "c3", label: "Close out the day", hint: "kronos · 3 questions", glyph: "clock", color: "#b79cff", run: () => { nav("/kronos"); push("Close-out opened", "#b79cff"); } },
      { id: "c4", label: "Render the debate brief as a deck", hint: "forge · pptxgenjs", glyph: "layers", color: "#ff5b21", run: () => { nav("/forge"); push("Forge loaded debate.brief → deck.spec", "#ff5b21"); } },
      { id: "c5", label: "Draft a formal letter", hint: "quill · formal pack", glyph: "pen", color: "#8a6a2f", run: () => { nav("/quill"); push("Quill opened · formal pack", "#8a6a2f"); } },
    ];
  }, [nav, push]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return commands;
    return commands.filter((c) =>
      c.label.toLowerCase().includes(term) || c.hint.toLowerCase().includes(term));
  }, [commands, q]);

  useEffect(() => { if (cursor > filtered.length - 1) setCursor(0); }, [filtered.length, cursor]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { onClose(); play("close"); }
      if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => (c + 1) % Math.max(1, filtered.length)); play("hover"); }
      if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => (c - 1 + filtered.length) % Math.max(1, filtered.length)); play("hover"); }
      if (e.key === "Enter") { const item = filtered[cursor]; if (item) { play("open"); item.run(); onClose(); } }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, filtered, cursor, onClose, play]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="cmd-scrim"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          role="dialog" aria-modal="true" aria-label="Command palette"
        >
          <motion.div
            className="cmd"
            initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cmd__bar">
              <Search size={14} style={{ color: "#56534e" }} />
              <input
                ref={inputRef}
                className="cmd__input"
                placeholder="Open a room, or state an intent…"
                value={q}
                onChange={(e) => { setQ(e.target.value); play("type"); }}
              />
              <span style={{ fontSize: 9, letterSpacing: "0.18em", color: "#56534e" }}>SYSTEM</span>
            </div>
            <div className="cmd__list" role="listbox">
              {filtered.length === 0 && (
                <div style={{ padding: "16px 12px", fontSize: 11.5, color: "#77736c" }}>
                  No command matches “{q}”. The router would hand this to Scout as a question.
                </div>
              )}
              {filtered.map((c, i) => {
                const Icon = TOOL_ICONS[c.glyph];
                return (
                  <button
                    key={c.id}
                    className={`cmd__item ${i === cursor ? "is-on" : ""}`}
                    style={{ ["--g" as string]: c.color }}
                    onMouseEnter={() => { setCursor(i); play("hover"); }}
                    onClick={() => { play("open"); c.run(); onClose(); }}
                    role="option" aria-selected={i === cursor}
                  >
                    <span className="cmd__glyph"><Icon size={12} strokeWidth={1.6} /></span>
                    <span>{c.label}</span>
                    <small>{c.hint}</small>
                  </button>
                );
              })}
            </div>
            <div className="cmd__foot">
              <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <CornerDownLeft size={10} /> RUN
              </span>
              <span>↑↓ MOVE</span>
              <span>ESC CLOSE</span>
              <span style={{ marginLeft: "auto" }}>⌘K</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
