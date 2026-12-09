import { useRef } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { prefersReduced } from "../motion/tokens";

/**
 * The hero object, built in CSS 3D so it renders on any GPU — no WebGL
 * context, no shader compile, nothing to fail. Drag it to spin it; the outer
 * pair of values is spring-loaded so release feels weighted.
 */
export function Orbit({ labels }: { labels: [string, string] }) {
  const rx = useMotionValue(-16);
  const ry = useMotionValue(-18);
  const srx = useSpring(rx, { stiffness: 60, damping: 16, mass: 0.9 });
  const sry = useSpring(ry, { stiffness: 60, damping: 16, mass: 0.9 });
  const drag = useRef<{ x: number; y: number; rx: number; ry: number } | null>(null);

  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced()) return;
    drag.current = { x: e.clientX, y: e.clientY, rx: rx.get(), ry: ry.get() };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const d = drag.current;
    ry.set(d.ry + (e.clientX - d.x) * 0.34);
    rx.set(Math.max(-72, Math.min(38, d.rx - (e.clientY - d.y) * 0.26)));
  };

  const up = () => {
    drag.current = null;
  };

  const nudge = (e: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current || prefersReduced()) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    ry.set(-18 + px * 26);
    rx.set(-16 + py * 18);
  };

  return (
    <div
      className="orbit"
      onPointerDown={down}
      onPointerMove={(e) => {
        move(e);
        nudge(e);
      }}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={up}
      role="img"
      aria-label={`${labels[0]} — drag to rotate the instrument`}
    >
      <div className="orbit__halo" aria-hidden="true" />
      <motion.div
        className="orbit__drag"
        style={{ rotateX: srx, rotateY: sry, transformPerspective: 1400 }}
      >
        <div className="orbit__spin">
          <div className="orbit__ring orbit__ring--a" />
          <div className="orbit__ring orbit__ring--b" />
          <div className="orbit__ring orbit__ring--c" />

          <div className="orbit__core">
            <span className="orbit__sheen" />
            <span className="orbit__iris" />
          </div>

          <span className="orbit__sat orbit__sat--1" />
          <span className="orbit__sat orbit__sat--2" />
          <span className="orbit__sat orbit__sat--3" />
          <span className="orbit__sat orbit__sat--4" />
          <span className="orbit__sat orbit__sat--5" />
          <span className="orbit__sat orbit__sat--6" />
        </div>

        <div className="orbit__band">
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <defs>
              <path id="orbit-arc" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
            </defs>
            <text>
              <textPath href="#orbit-arc" startOffset="0">
                {labels[0]} · {labels[1]} · SIX ROOMS · ONE SPINE ·
              </textPath>
            </text>
          </svg>
        </div>
      </motion.div>
      <span className="orbit__grab">drag</span>
    </div>
  );
}
