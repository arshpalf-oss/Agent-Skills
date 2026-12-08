import { useEffect, useRef } from "react";

/**
 * Thinking orb — monochrome dot field with six semantic agent states.
 * Contract from the `thinking-orbs` skill: only 20 or 64 pixel sizes, one of
 * six states, `paused` freezes the frame, indeterminate only, aria-labelled.
 */
export type OrbState = "working" | "searching" | "solving" | "listening" | "composing" | "shaping";

const DOTS = 26;

const hexToRgb = (hex: string) => {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
};

export function Orb({
  state = "working",
  size = 20,
  paused = false,
  label,
  ink = "#f4f1ea",
  className,
}: {
  state?: OrbState;
  size?: 20 | 64;
  paused?: boolean;
  label?: string;
  /** dot colour — light worlds pass a dark ink */
  ink?: string;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(state);
  const pausedRef = useRef(paused);
  const inkRef = useRef(hexToRgb(ink));
  stateRef.current = state;
  pausedRef.current = paused;
  inkRef.current = hexToRgb(ink);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cx = size / 2;
    const cy = size / 2;
    const R = size * 0.31;
    const dot = Math.max(0.9, size * 0.055);
    let raf = 0;
    let t = 0;

    const draw = () => {
      const s = stateRef.current;
      t += pausedRef.current || reduce ? 0 : 0.0165;
      ctx.clearRect(0, 0, size, size);

      for (let i = 0; i < DOTS; i++) {
        const p = i / DOTS;
        let x = 0;
        let y = 0;
        let a = 0.55;
        let r = dot;

        switch (s) {
          case "working": {
            const ang = p * Math.PI * 2 + t * 1.5;
            const wave = 0.72 + 0.28 * Math.sin(t * 2.4 + p * Math.PI * 3);
            x = Math.cos(ang) * R * wave;
            y = Math.sin(ang) * R * wave;
            a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3 + p * 9));
            break;
          }
          case "searching": {
            const ang = p * Math.PI * 2 + t * 0.6;
            const rad = R * (0.5 + 1.15 * (0.5 + 0.5 * Math.sin(t * 1.1 + p * 7)));
            x = Math.cos(ang) * rad;
            y = Math.sin(ang) * rad * 0.62;
            a = 0.28 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.7 + p * 5));
            break;
          }
          case "solving": {
            const k = 0.5 + 0.5 * Math.sin(t * 1.35);
            const ang = p * Math.PI * 2 + (1 - k) * 2.2;
            const rad = R * (0.18 + 0.95 * k);
            x = Math.cos(ang) * rad;
            y = Math.sin(ang) * rad;
            a = 0.3 + 0.6 * k;
            break;
          }
          case "listening": {
            const ang = p * Math.PI * 2;
            const amp = 0.55 + 0.45 * Math.abs(Math.sin(t * 3.1 + p * 2.1));
            x = Math.cos(ang) * R * amp;
            y = Math.sin(ang) * R * amp;
            a = 0.4 + 0.5 * amp;
            r = dot * (0.75 + 0.7 * amp);
            break;
          }
          case "composing": {
            const lane = (p * 3) % 1;
            const row = Math.floor(p * 3) % 3;
            x = -R * 1.3 + lane * R * 2.6;
            y = (row - 1) * R * 0.85 + Math.sin(t * 2.6 + p * 12) * dot * 1.6;
            a = 0.3 + 0.5 * Math.abs(Math.sin(t * 2 + p * 8));
            break;
          }
          case "shaping": {
            const k = 0.5 + 0.5 * Math.sin(t * 0.9);
            const ang = p * Math.PI * 2 + t * 0.4;
            const ringX = Math.cos(ang) * R * 1.25;
            const ringY = Math.sin(ang) * R * 1.25;
            const gx = ((i % 6) - 2.5) / 2.5;
            const gy = (Math.floor(i / 6) - 2) / 2;
            const sqX = gx * R * 1.3;
            const sqY = gy * R * 1.3;
            x = ringX * k + sqX * (1 - k);
            y = ringY * k + sqY * (1 - k);
            a = 0.35 + 0.45 * (0.5 + 0.5 * k);
            break;
          }
        }

        ctx.beginPath();
        ctx.arc(cx + x, cy + y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${inkRef.current}, ${a})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(raf);
  }, [size]);

  return (
    <canvas
      ref={ref}
      className={className}
      style={{ width: size, height: size, display: "block", flex: "none" }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}

/** Orb + status text — the "real activity" pattern, no layout utility classes. */
export function OrbStatus({
  state,
  text,
  size = 20,
  ink,
}: {
  state: OrbState;
  text: string;
  size?: 20 | 64;
  ink?: string;
}) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <Orb state={state} size={size} ink={ink} />
      <span
        style={{
          fontFamily: "var(--mono)",
          fontSize: 8.5,
          letterSpacing: "0.18em",
          textTransform: "uppercase",
        }}
      >
        {text}
      </span>
    </span>
  );
}
