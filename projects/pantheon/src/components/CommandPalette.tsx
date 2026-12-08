import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CornerDownLeft, Search } from "lucide-react";
import { TOOLS } from "../data/mock";
import { TOOL_ICONS } from "./icons";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";

type Cmd = {
  id: string;
  label: string;
  hint: string;
  glyph: string;
  accent: string;
  run: () => void;
};

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate();
  const { play } = useSound();
  const { push } = useToasts();
  const [q, setQ] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQ("");
      setCursor(0);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const commands: Cmd[] = useMemo(() => {
    const navs = TOOLS.map((t) => ({
      id: `go-${t.id}`,
      label: `Open ${t.name}`,
      hint: t.role,
      glyph: t.glyph,
      accent: t.accent,
      run: () => {
        nav(t.route);
        push(`${t.name} opened`, t.accent);
      },
    }));

    return [
      ...navs,
      {
        id: "cmd-capture",
        label: "Start lecture capture",
        hint: "Study Desk · keyword ticker",
        glyph: "book",
        accent: "#8ce99a",
        run: () => {
          nav("/study");
          push("Lecture capture armed · press space to stamp a keyword", "#8ce99a");
        },
      },
      {
        id: "cmd-check",
        label: "Fact-check a claim",
        hint: "Scout · verification pass",
        glyph: "radar",
        accent: "#7fe3ff",
        run: () => {
          nav("/scout");
          push("Scout ready · paste the claim", "#7fe3ff");
        },
      },
      {
        id: "cmd-closeout",
        label: "Close out the day",
        hint: "Kronos · 3 questions",
        glyph: "clock",
        accent: "#b79cff",
        run: () => {
          nav("/kronos");
          push("Close-out opened · 3 questions", "#b79cff");
        },
      },
      {
        id: "cmd-deck",
        label: "Render a deck from the debate brief",
        hint: "Forge · pptxgenjs",
        glyph: "layers",
        accent: "#ff7a5c",
        run: () => {
          nav("/forge");
          push("Forge loaded debate.brief → deck.spec", "#ff7a5c");
        },
      },
      {
        id: "cmd-letter",
        label: "Draft a formal letter",
        hint: "Quill · formal pack",
        glyph: "pen",
        accent: "#ffb86b",
        run: () => {
          nav("/quill");
          push("Quill opened · Formal letter pack", "#ffb86b");
        },
      },
    ];
  }, [nav, push]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return commands;
    return commands.filter(
      (c) =>
        c.label.toLowerCase().includes(term) ||
        c.hint.toLowerCase().includes(term) ||
        c.id.includes(term),
    );
  }, [commands, q]);

  useEffect(() => {
    if (cursor > filtered.length - 1) setCursor(0);
  }, [filtered.length, cursor]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        play("close");
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setCursor((c) => (c + 1) % Math.max(1, filtered.length));
        play("hover");
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setCursor((c) => (c - 1 + filtered.length) % Math.max(1, filtered.length));
        play("hover");
      }
      if (e.key === "Enter") {
        const item = filtered[cursor];
        if (item) {
          play("open");
          item.run();
          onClose();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, filtered, cursor, onClose, play]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="cmd-scrim"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
        >
          <motion.div
            className="cmd"
            initial={{ opacity: 0, y: -14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.99 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ position: "relative" }}>
              <Search
                size={15}
                style={{ position: "absolute", left: 18, top: 19, color: "var(--ink-ghost)" }}
              />
              <input
                ref={inputRef}
                className="cmd__input"
                style={{ paddingLeft: 44 }}
                placeholder="Search tools, or type an intent…"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  play("type");
                }}
              />
            </div>

            <div className="cmd__list" role="listbox">
              {filtered.length === 0 && (
                <div style={{ padding: "18px 14px", color: "var(--ink-faint)", fontSize: 12 }}>
                  No command matches “{q}”. The router would hand this to Scout as a question.
                </div>
              )}
              {filtered.map((c, i) => {
                const Icon = TOOL_ICONS[c.glyph];
                return (
                  <button
                    key={c.id}
                    className={`cmd__item ${i === cursor ? "is-on" : ""}`}
                    onMouseEnter={() => {
                      setCursor(i);
                      play("hover");
                    }}
                    onClick={() => {
                      play("open");
                      c.run();
                      onClose();
                    }}
                    role="option"
                    aria-selected={i === cursor}
                  >
                    <span className="cmd__glyph" style={{ ["--g" as string]: c.accent }}>
                      <Icon size={14} strokeWidth={1.6} />
                    </span>
                    <span>{c.label}</span>
                    <small>{c.hint}</small>
                    <ArrowRight size={12} style={{ color: "var(--ink-ghost)", marginLeft: 8 }} />
                  </button>
                );
              })}
            </div>

            <div className="cmd__foot">
              <span className="row gap-4">
                <CornerDownLeft size={10} /> run
              </span>
              <span>↑ ↓ move</span>
              <span>esc close</span>
              <span style={{ marginLeft: "auto", color: "var(--brass)", opacity: 0.7 }}>
                routes by intent
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
