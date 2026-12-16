import { useState } from "react";
import { sfx } from "../../lib/audio";
import type { Lecture } from "./studyData";

/** Recent lectures as a 3D fanned stack. Click the front card to send it to the back; Open goes to its notes. */
export function Stack({ lectures, onOpen }: { lectures: Lecture[]; onOpen: (id: string) => void }) {
  const ls = lectures.filter((l) => l.status === "built").slice(0, 5);
  const [f, setF] = useState(0);
  if (!ls.length) return <p className="sd-sm">No lectures yet.</p>;
  return (
    <div className="sd-stack">
      {ls.map((l, i) => {
        const d = (i - f + ls.length) % ls.length;
        const lines = l.sections.reduce((a, s) => a + s.lines.length, 0);
        return (
          <div key={l.id} className="sd-sc" style={{ transform: `translate3d(${d * 16}px,${d * -14}px,${-d * 40}px) rotateX(${d * 2}deg) rotateZ(${d * 1.4}deg)`, zIndex: ls.length - d, opacity: d > 3 ? 0 : 1 - d * 0.12 }}
            onClick={() => { if (d === 0) { sfx.sTap(); setF((f + 1) % ls.length); } }}>
            <em>{l.subject}</em><b>{l.title}</b><small>{l.date} · {lines} lines{l.sample ? " · sample" : ""}</small>
            {d === 0 && <button className="sd-ghost" onClick={(e) => { e.stopPropagation(); onOpen(l.id); }}>Open notes</button>}
          </div>
        );
      })}
    </div>
  );
}
