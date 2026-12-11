import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { sfx } from "../lib/audio";
import { TOOLS } from "../lib/tools";
import type { World } from "../world/world";

const KEYS = ["a", "s", "d", "f", "g"];

/** Controls for the 3D core plus a five-pad sampler and a focus timer. Sample interactions only. */
export function Playground({ world, onPing }: { world: MutableRefObject<World | null>; onPing: () => void }) {
  const [shape, setShape] = useState(-1);
  const [dens, setDens] = useState(100);
  const [lit, setLit] = useState(-1);
  const [left, setLeft] = useState(25 * 60);
  const [run, setRun] = useState(false);
  const litT = useRef(0);

  const hit = (i: number) => {
    sfx.node(i);
    setLit(i);
    clearTimeout(litT.current);
    litT.current = window.setTimeout(() => setLit(-1), 160);
    world.current?.pulse();
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA") return;
      const i = KEYS.indexOf(e.key.toLowerCase());
      if (i >= 0) hit(i);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setLeft((l) => (l <= 1 ? (setRun(false), 25 * 60) : l - 1)), 1000);
    return () => clearInterval(id);
  }, [run]);

  const pick = (i: number) => { setShape(i); world.current?.setCoreShape(i); sfx.node(Math.max(0, i)); };
  const mm = String(Math.floor(left / 60)).padStart(2, "0"), ss = String(left % 60).padStart(2, "0");

  return (
    <div className="play">
      <div className="sh-big" data-reveal>
        <span className="mono dim">06 / PLAYGROUND</span>
        <h2>Shape the core.</h2>
        <p className="dim">The 3D core is live. Morph it, explode it, thin it out. Drag anywhere empty to spin it.</p>
      </div>
      <div className="play-grid" data-ui>
        <div className="tile">
          <span className="mono dim">CORE SHAPE</span>
          <div className="pill-row">
            <button className={`chip ${shape === -1 ? "on" : ""}`} onClick={() => pick(-1)}><b>Sphere</b></button>
            {TOOLS.map((t, i) => <button key={t.id} className={`chip ${shape === i ? "on" : ""}`} onClick={() => pick(i)}><b>{t.name}</b></button>)}
          </div>
          <div className="pill-row">
            <button className="btn solid" onClick={() => { world.current?.explode(); sfx.ping(); }} data-cursor="Boom">Explode ↯</button>
            <button className="btn" onClick={onPing}>Ping</button>
          </div>
          <label className="mono dim slider">PARTICLES {dens}%
            <input type="range" min={10} max={100} value={dens} onChange={(e) => { const v = Number(e.target.value); setDens(v); world.current?.setDensity(v / 100); }} />
          </label>
        </div>
        <div className="tile">
          <span className="mono dim">PADS · KEYS A S D F G</span>
          <div className="pads">
            {TOOLS.map((t, i) => (
              <button key={t.id} className={`pad ${lit === i ? "lit" : ""}`} onPointerDown={() => hit(i)} data-cursor="Play">
                <span className="mono">{KEYS[i].toUpperCase()}</span><b>{t.name}</b>
              </button>
            ))}
          </div>
        </div>
        <div className="tile">
          <span className="mono dim">FOCUS TIMER</span>
          <div className="timer">{mm}:{ss}</div>
          <div className="pill-row">
            <button className="btn solid" onClick={() => { setRun((r) => !r); sfx.toggle(!run); }}>{run ? "Pause" : "Start"}</button>
            <button className="btn" onClick={() => { setRun(false); setLeft(25 * 60); }}>Reset</button>
          </div>
        </div>
      </div>
    </div>
  );
}
