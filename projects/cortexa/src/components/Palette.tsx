import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { sfx } from "../lib/audio";
import { TOOLS } from "../lib/tools";
import { CHAPTERS } from "./Hud";

export type Cmd = { id: string; label: string; hint: string; run: () => void };

/** Ctrl/Cmd+K command palette. Arrow keys to move, Enter to run, Esc to close. */
export function Palette({ open, onClose, cmds }: { open: boolean; onClose: () => void; cmds: Cmd[] }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useMemo(() => cmds.filter((c) => (c.label + c.hint).toLowerCase().includes(q.toLowerCase())), [cmds, q]);

  useEffect(() => {
    if (!open) return;
    setQ(""); setSel(0);
    input.current?.focus();
    gsap.fromTo(root.current, { opacity: 0, y: 16, scale: 0.98 }, { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: "power3.out" });
    sfx.toggle(true);
  }, [open]);

  if (!open) return null;
  const run = (c?: Cmd) => { if (!c) return; sfx.tick(1.4); onClose(); c.run(); };
  return (
    <div className="pal-back" onMouseDown={onClose} data-ui>
      <div className="pal" ref={root} onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Command palette">
        <input ref={input} value={q} placeholder="Type a command or a tool name" onChange={(e) => { setQ(e.target.value); setSel(0); }}
          onKeyDown={(e) => {
            if (e.key === "Escape") onClose();
            if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(list.length - 1, s + 1)); sfx.tick(); }
            if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); sfx.tick(); }
            if (e.key === "Enter") run(list[sel]);
          }} />
        <ul>
          {list.map((c, i) => (
            <li key={c.id}>
              <button className={i === sel ? "on" : ""} onMouseEnter={() => setSel(i)} onClick={() => run(c)}>
                <span>{c.label}</span><span className="mono dim">{c.hint}</span>
              </button>
            </li>
          ))}
          {!list.length && <li className="mono dim empty">No match</li>}
        </ul>
      </div>
    </div>
  );
}

export const toolCmds = (open: (i: number) => void): Cmd[] => TOOLS.map((t, i) => ({ id: t.id, label: `Open ${t.name}`, hint: t.tag, run: () => open(i) }));
export const chapterCmds = (jump: (i: number) => void): Cmd[] => CHAPTERS.map((c, i) => ({ id: `ch${i}`, label: `Go to ${c}`, hint: `chapter ${i + 1}`, run: () => jump(i) }));
