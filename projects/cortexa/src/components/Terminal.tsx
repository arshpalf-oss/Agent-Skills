import { useRef, useState } from "react";
import { sfx } from "../lib/audio";
import { TOOLS } from "../lib/tools";

type Line = { t: string; me?: boolean };
type Props = { onOpen: (i: number) => void; onPing: () => void; onEnergy: (v: number) => void; onSound: (on: boolean) => void; onTop: () => void };

/** A tiny shell. Everything on the page can be driven from here. */
export function Terminal({ onOpen, onPing, onEnergy, onSound, onTop }: Props) {
  const [lines, setLines] = useState<Line[]>([{ t: "axiom shell ready. type help" }]);
  const [v, setV] = useState("");
  const hist = useRef<string[]>([]);
  const hi = useRef(0);
  const box = useRef<HTMLDivElement>(null);

  const say = (...t: string[]) => setLines((l) => [...l.slice(-40), ...t.map((x) => ({ t: x }))]);
  const exec = (raw: string) => {
    const cmd = raw.trim();
    setLines((l) => [...l, { t: cmd, me: true }]);
    if (!cmd) return;
    hist.current.push(cmd); hi.current = hist.current.length;
    const [c, ...a] = cmd.toLowerCase().split(/\s+/);
    if (c === "help") say("help · tools · open <tool> · ping · energy <0-100> · sound on|off · top · clear");
    else if (c === "tools") TOOLS.forEach((t) => say(`${t.n}  ${t.name.padEnd(7)} ${t.line}`));
    else if (c === "open") {
      const i = TOOLS.findIndex((t) => t.id === a[0] || t.n === a[0] || t.n === "0" + a[0]);
      if (i < 0) { sfx.error(); say(`no tool called "${a[0] ?? ""}"`); } else { say(`opening ${TOOLS[i].name}...`); setTimeout(() => onOpen(i), 350); }
    } else if (c === "ping") { onPing(); say("pong"); }
    else if (c === "energy") { const n = Number(a[0]); if (Number.isNaN(n)) { sfx.error(); say("usage: energy 0-100"); } else { onEnergy(Math.min(1, Math.max(0, n / 100))); say(`energy ${Math.round(n)}`); } }
    else if (c === "sound") { onSound(a[0] !== "off"); say(`sound ${a[0] === "off" ? "off" : "on"}`); }
    else if (c === "top") { onTop(); say("scrolling up"); }
    else if (c === "clear") setLines([]);
    else { sfx.error(); say(`unknown command: ${c}`); }
    setTimeout(() => box.current?.scrollTo({ top: 9999 }), 0);
  };

  return (
    <div className="term" data-ui onClick={() => box.current?.querySelector("input")?.focus()} data-cursor="Type">
      <div className="term-bar mono dim"><span>AXIOM SHELL</span><span>sample commands only, no backend</span></div>
      <div className="term-out mono" ref={box}>
        {lines.map((l, i) => <div key={i} className={l.me ? "me" : ""}>{l.me ? "› " : ""}{l.t}</div>)}
        <label className="term-in"><span>›</span>
          <input value={v} spellCheck={false} autoComplete="off" aria-label="Shell input"
            onChange={(e) => setV(e.target.value)}
            onKeyDown={(e) => {
              sfx.key();
              if (e.key === "Enter") { exec(v); setV(""); }
              if (e.key === "ArrowUp") { hi.current = Math.max(0, hi.current - 1); setV(hist.current[hi.current] ?? ""); }
              if (e.key === "ArrowDown") { hi.current = Math.min(hist.current.length, hi.current + 1); setV(hist.current[hi.current] ?? ""); }
            }} />
        </label>
      </div>
    </div>
  );
}
