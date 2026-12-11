import { useState } from "react";
import { TOOLS } from "../lib/tools";
import { sfx } from "../lib/audio";

/** How the tools hand work to each other. Paths draw in on scroll (see Home). */
const P: [number, number][] = [[500, 70], [820, 200], [700, 420], [300, 420], [180, 200]];
const FLOWS: { a: number; b: number; label: string; t: number }[] = [
  { a: 0, b: 1, label: "highlights", t: 0.5 },
  { a: 1, b: 2, label: "draft", t: 0.5 },
  { a: 0, b: 2, label: "facts", t: 0.3 },
  { a: 4, b: 3, label: "deadlines", t: 0.5 },
  { a: 4, b: 2, label: "exam sheets", t: 0.7 },
  { a: 3, b: 1, label: "reminders", t: 0.3 },
];
// order of TOOLS: scout, quill, forge, kronos, study → pentagon positions above are listed in the same order
const pt = (i: number) => P[i];

export function Flow() {
  const [hot, setHot] = useState(-1);
  return (
    <svg className="flow" viewBox="0 0 1000 500" role="img" aria-label="Tool hand-offs: Scout to Quill and Forge, Quill to Forge, Study to Kronos and Forge, Kronos to Quill">
      {FLOWS.map((f, k) => {
        const [x1, y1] = pt(f.a), [x2, y2] = pt(f.b);
        const mx = (x1 + x2) / 2 + (500 - (x1 + x2) / 2) * 0.35, my = (y1 + y2) / 2 + (250 - (y1 + y2) / 2) * 0.35;
        const q = (u: number, a: number, c: number, b: number) => (1 - u) * (1 - u) * a + 2 * (1 - u) * u * c + u * u * b;
        const lx = q(f.t, x1, mx, x2), ly = q(f.t, y1, my, y2);
        const on = hot === f.a || hot === f.b;
        return (
          <g key={k} className={`fl ${on ? "on" : ""} ${hot >= 0 && !on ? "off" : ""}`}>
            <path className="fl-p" d={`M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`} pathLength={1} />
            <text x={lx} y={ly - 8} className="mono fl-t" textAnchor="middle">{f.label.toUpperCase()}</text>
          </g>
        );
      })}
      {TOOLS.map((t, i) => {
        const [x, y] = pt(i);
        return (
          <g key={t.id} className={`fn ${hot === i ? "on" : ""}`} transform={`translate(${x} ${y})`} tabIndex={0}
            onMouseEnter={() => { setHot(i); sfx.node(i); }} onMouseLeave={() => setHot(-1)} onFocus={() => setHot(i)} onBlur={() => setHot(-1)}>
            <circle r="34" className="fn-c" />
            <circle r="46" className="fn-r" />
            <text y="5" textAnchor="middle" className="fn-n">{t.name}</text>
            <text y="62" textAnchor="middle" className="mono fn-s">{t.n}</text>
          </g>
        );
      })}
    </svg>
  );
}
