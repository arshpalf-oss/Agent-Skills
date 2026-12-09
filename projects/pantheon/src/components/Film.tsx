import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useRaf } from "../motion/useRaf";
import { prefersReduced } from "../motion/tokens";

const DURATION = 16; // seconds, four shots
const SHOTS = [0, 4, 8, 12, 16];

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/** a 16-second procedural motion piece — no footage, no video file, drawn live */
export function Film({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const t = useRef(0);
  const playing = useRef(true);
  const [ui, setUi] = useState({ t: 0, playing: true });
  const grain = useRef<Uint8Array | null>(null);

  useEffect(() => {
    grain.current = new Uint8Array(256 * 2);
    for (let i = 0; i < grain.current.length; i++) grain.current[i] = Math.random() * 255;
  }, []);

  useRaf(host, (_s, dt) => {
    const cvs = canvas.current;
    const box = host.current;
    if (!cvs || !box) return;
    const ctx = cvs.getContext("2d");
    if (!ctx) return;

    if (playing.current) t.current = (t.current + dt) % DURATION;
    const T = t.current;

    const dpr = Math.min(1.25, window.devicePixelRatio || 1);
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (cvs.width !== Math.round(w * dpr) || cvs.height !== Math.round(h * dpr)) {
      cvs.width = Math.round(w * dpr);
      cvs.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const shot = SHOTS.findIndex((s, i) => T >= s && T < SHOTS[i + 1]);
    const p = clamp01((T - SHOTS[Math.max(0, shot)]) / 4);
    const flash = (() => {
      const fromCut = Math.min(T - SHOTS[Math.max(0, shot)], SHOTS[shot + 1] - T);
      return fromCut < 0.12 ? 1 - fromCut / 0.12 : 0;
    })();

    // ── shot 1 · the spine
    if (shot === 0) {
      ctx.fillStyle = "#08080c";
      ctx.fillRect(0, 0, w, h);
      const reveal = ease(clamp01(p * 1.7));
      const line = "EVERY CLAIM CARRIES ITS RECEIPT";
      ctx.font = `500 ${Math.max(9, w * 0.0125)}px "JetBrains Mono Variable", monospace`;
      ctx.fillStyle = "rgba(244,241,234,0.30)";
      ctx.textAlign = "center";
      ctx.fillText("PANTHEON · 01", w / 2, h * 0.3);
      ctx.font = `400 ${Math.max(20, w * 0.043)}px "JetBrains Mono Variable", monospace`;
      ctx.fillStyle = "#f4f1ea";
      ctx.fillText(line.slice(0, Math.floor(line.length * reveal)), w / 2, h * 0.56);
      ctx.strokeStyle = "rgba(244,241,234,0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w / 2 - w * 0.16 * reveal, h * 0.65);
      ctx.lineTo(w / 2 + w * 0.16 * reveal, h * 0.65);
      ctx.stroke();
    }

    // ── shot 2 · the orbits
    if (shot === 1) {
      ctx.fillStyle = "#05070a";
      ctx.fillRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const base = Math.min(w, h) * 0.34;
      for (let k = 0; k < 3; k++) {
        const r = base * (0.5 + k * 0.26);
        ctx.beginPath();
        ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ease(clamp01(p * 1.3 - k * 0.12)));
        ctx.strokeStyle = `rgba(143,240,255,${0.5 - k * 0.13})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 - Math.PI / 2 + p * 0.9;
        const appear = clamp01(p * 2 - i * 0.08);
        if (appear <= 0) continue;
        const x = cx + Math.cos(a) * base * 0.82;
        const y = cy + Math.sin(a) * base * 0.82;
        ctx.beginPath();
        ctx.arc(x, y, 2.6 * appear, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200,250,255,${appear})`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, 12 * appear, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(143,240,255,${0.22 * appear})`;
        ctx.stroke();
      }
      ctx.font = `400 ${Math.max(8, w * 0.0105)}px "JetBrains Mono Variable", monospace`;
      ctx.fillStyle = "rgba(200,240,255,0.55)";
      ctx.textAlign = "left";
      ctx.fillText("SEVEN WORLDS · ONE GRAPH", w * 0.06, h * 0.9);
    }

    // ── shot 3 · the index
    if (shot === 2) {
      ctx.fillStyle = "#0b0f1e";
      ctx.fillRect(0, 0, w, h);
      const cols = 18;
      const rows = 9;
      const gw = w * 0.62;
      const gh = h * 0.5;
      const x0 = (w - gw) / 2;
      const y0 = (h - gh) / 2;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const k = (r * cols + c) / (rows * cols);
          const on = k < ease(clamp01(p * 1.4));
          const pulse = 0.35 + 0.65 * Math.abs(Math.sin(p * 6 + k * 9));
          ctx.beginPath();
          ctx.arc(x0 + (c / (cols - 1)) * gw, y0 + (r / (rows - 1)) * gh, 1.5, 0, Math.PI * 2);
          ctx.fillStyle = on ? `rgba(216,184,120,${0.35 + pulse * 0.65})` : "rgba(216,184,120,0.08)";
          ctx.fill();
        }
      }
      ctx.textAlign = "center";
      ctx.font = `300 ${Math.max(30, w * 0.07)}px "Geist Variable", sans-serif`;
      ctx.fillStyle = "#f4f1ea";
      ctx.fillText(String(Math.round(308 * ease(clamp01(p * 1.2)))), w / 2, h * 0.86);
      ctx.font = `400 ${Math.max(8, w * 0.0105)}px "JetBrains Mono Variable", monospace`;
      ctx.fillStyle = "rgba(244,241,234,0.5)";
      ctx.fillText("SKILLS INDEXED", w / 2, h * 0.93);
    }

    // ── shot 4 · the title
    if (shot === 3) {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#2b36ff");
      g.addColorStop(0.6, "#4d3ba8");
      g.addColorStop(1, "#0a0714");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const rise = ease(clamp01(p * 1.5));
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, h * 0.78);
      ctx.clip();
      ctx.textAlign = "center";
      ctx.font = `400 ${Math.max(34, w * 0.098)}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = "#fff";
      ctx.fillText("Pantheon", w / 2, h * 0.46 + (1 - rise) * h * 0.3);
      ctx.restore();
      ctx.textAlign = "center";
      ctx.font = `400 ${Math.max(9, w * 0.012)}px "JetBrains Mono Variable", monospace`;
      ctx.fillStyle = `rgba(255,255,255,${0.35 + rise * 0.45})`;
      ctx.fillText("SIX ROOMS · ONE SPINE", w / 2, h * 0.6);
    }

    // cut flash + scanlines + grain
    if (flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${flash * 0.09})`;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);

    if (grain.current) {
      const gd = ctx.getImageData(0, 0, Math.min(64, cvs.width), Math.min(64, cvs.height));
      for (let i = 0; i < gd.data.length; i += 4) {
        const n = grain.current[(i / 4) % grain.current.length];
        gd.data[i] += n % 12;
        gd.data[i + 1] += n % 12;
        gd.data[i + 2] += n % 12;
      }
      ctx.putImageData(gd, 0, 0);
    }

    setUi({ t: T, playing: playing.current });
  });

  useEffect(() => {
    if (prefersReduced()) {
      playing.current = false;
      t.current = 12.6;
    }
  }, []);

  const pct = (ui.t / DURATION) * 100;
  const tc = `${String(Math.floor(ui.t)).padStart(2, "0")}:${String(
    Math.floor((ui.t % 1) * 24),
  ).padStart(2, "0")}`;

  return (
    <div className={`film ${className ?? ""}`} ref={host}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="film__ui">
        <button
          className="film__btn"
          onClick={() => {
            playing.current = !playing.current;
            setUi((u) => ({ ...u, playing: playing.current }));
          }}
          aria-label={ui.playing ? "Pause film" : "Play film"}
        >
          {ui.playing ? <Pause size={9} /> : <Play size={9} />}
        </button>
        <div className="film__bar" role="presentation">
          <span style={{ width: `${pct}%` }} />
          {SHOTS.slice(0, 4).map((s) => (
            <i key={s} style={{ left: `${(s / DURATION) * 100}%` }} />
          ))}
        </div>
        <span className="film__tc">{tc}</span>
      </div>
    </div>
  );
}
