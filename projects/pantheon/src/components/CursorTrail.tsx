import { useEffect, useRef } from "react";
import { useRaf } from "../motion/useRaf";
import { finePointer, prefersReduced } from "../motion/tokens";

type Dot = { x: number; y: number; vx: number; vy: number; life: number; r: number };

/**
 * Halftone cursor trail — dots stamped along the pointer path, sized by speed,
 * fading on an exponential. Canvas 2D rather than a second WebGL context, gated
 * to fine pointers, normal motion, and a visible tab (the `add-shader-cursor-trail`
 * lifecycle contract, without the WebGPU payload).
 */
export function CursorTrail({ ink = "255,255,255", size = 2.4 }: { ink?: string; size?: number }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const dots = useRef<Dot[]>([]);
  const pointer = useRef({ x: 0, y: 0, px: 0, py: 0, has: false });
  const enabled = useRef(false);

  useEffect(() => {
    enabled.current = finePointer() && !prefersReduced();
    const cvs = canvas.current;
    const box = host.current;
    if (!cvs || !box || !enabled.current) return;

    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const resize = () => {
      cvs.width = Math.round(window.innerWidth * dpr);
      cvs.height = Math.round(window.innerHeight * dpr);
    };
    resize();
    window.addEventListener("resize", resize);

    let lastStamp = 0;
    const onMove = (e: PointerEvent) => {
      const p = pointer.current;
      p.x = e.clientX;
      p.y = e.clientY;
      if (!p.has) {
        p.px = p.x;
        p.py = p.y;
        p.has = true;
      }
      const now = performance.now();
      if (now - lastStamp < 16) return;
      lastStamp = now;
      const dx = p.x - p.px;
      const dy = p.y - p.py;
      const speed = Math.hypot(dx, dy);
      p.px = p.x;
      p.py = p.y;
      if (speed < 0.6) return;
      // one clamp per 22px of travel, sizes scaled by speed
      const step = 22;
      const n = Math.min(6, Math.floor(speed / step));
      for (let i = 1; i <= n; i++) {
        dots.current.push({
          x: p.x - (dx * i) / n,
          y: p.y - (dy * i) / n,
          vx: 0,
          vy: 0,
          life: 1,
          r: size * (0.45 + Math.min(1.6, speed / 40)) * (0.7 + Math.random() * 0.6),
        });
      }
      if (dots.current.length > 220) dots.current.splice(0, dots.current.length - 220);
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
    };
  }, [size]);

  useRaf(host, (_t, dt) => {
    const cvs = canvas.current;
    if (!cvs || !enabled.current) return;
    const ctx = cvs.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const list = dots.current;
    for (let i = list.length - 1; i >= 0; i--) {
      const d = list[i];
      d.life -= dt * 1.55;
      if (d.life <= 0.02) {
        list.splice(i, 1);
        continue;
      }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += dt * 8;
      const r = d.r * (0.4 + d.life * 0.9);
      ctx.beginPath();
      ctx.arc(d.x, d.y, Math.max(0.35, r), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${ink},${(d.life * 0.5).toFixed(3)})`;
      ctx.fill();
    }
  });

  return (
    <div ref={host} className="cursor-trail" aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
