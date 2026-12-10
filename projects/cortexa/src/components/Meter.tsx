import { useEffect, useRef } from "react";
import { sfx } from "../lib/audio";

/** 32-bar level meter. Reads the live audio analyser; without sound it idles on a slow sine so it never looks dead. */
export function Meter({ energy }: { energy: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const e = useRef(energy);
  e.current = energy;

  useEffect(() => {
    const c = cv.current!;
    const g = c.getContext("2d")!;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = 192;
    const h = 40;
    c.width = w * dpr;
    c.height = h * dpr;
    g.scale(dpr, dpr);
    let raf = 0;
    const bars = new Float32Array(32);
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const live = sfx.bars();
      for (let i = 0; i < 32; i++) {
        const idle = (0.12 + 0.1 * e.current) * (0.5 + 0.5 * Math.sin(now / 700 + i * 0.5)) + 0.04;
        const target = sfx.muted ? idle : Math.max(idle, live[i] / 255);
        bars[i] += (target - bars[i]) * 0.25;
      }
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < 32; i++) {
        const bh = Math.max(2, bars[i] * h);
        g.fillStyle = `rgba(255,255,255,${0.25 + bars[i] * 0.75})`;
        g.fillRect(i * 6, h - bh, 3, bh);
      }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="meter">
      <span className="mono dim">SIGNAL</span>
      <canvas ref={cv} style={{ width: 192, height: 40 }} aria-hidden="true" />
    </div>
  );
}
