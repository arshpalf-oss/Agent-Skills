import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useRaf } from "../motion/useRaf";
import { prefersReduced } from "../motion/tokens";
import { useSound } from "../hooks/useSound";

const DURATION = 20;
const SHOT_LEN = 5;
const CHAPTERS = ["the spine", "the orbits", "the index", "the title"];

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * A twenty-second procedural film — four shots, drawn live on a canvas.
 * No footage, no video file, nothing to buffer: it starts on the first frame.
 * The timeline is scrubbable and every cut is a real seek target.
 */
export function Film({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const knob = useRef<HTMLSpanElement>(null);
  const tc = useRef<HTMLSpanElement>(null);
  const shotLabel = useRef<HTMLSpanElement>(null);
  const t = useRef(0);
  const playing = useRef(true);
  const scrubbing = useRef(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [shot, setShot] = useState(0);
  const [muted, setMuted] = useState(true);
  const { play } = useSound();

  useEffect(() => {
    if (prefersReduced()) {
      playing.current = false;
      setIsPlaying(false);
      t.current = 16.4;
    }
  }, []);

  const seekFromPointer = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget.getBoundingClientRect();
    const p = clamp01((e.clientX - el.left) / el.width);
    t.current = p * DURATION;
    if (bar.current) bar.current.style.transform = `scaleX(${p})`;
    if (knob.current) knob.current.style.left = `${p * 100}%`;
  };

  useRaf(host, (_s, dt) => {
    const cvs = canvas.current;
    const box = host.current;
    if (!cvs || !box) return;
    const ctx = cvs.getContext("2d");
    if (!ctx) return;

    if (playing.current && !scrubbing.current) t.current = (t.current + dt) % DURATION;
    const T = t.current;
    const idx = Math.min(3, Math.floor(T / SHOT_LEN));
    const p = clamp01((T - idx * SHOT_LEN) / SHOT_LEN);

    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (w < 2 || h < 2) return;
    if (cvs.width !== Math.round(w * dpr) || cvs.height !== Math.round(h * dpr)) {
      cvs.width = Math.round(w * dpr);
      cvs.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const fromCut = Math.min(T - idx * SHOT_LEN, SHOT_LEN - (T - idx * SHOT_LEN));
    const cut = fromCut < 0.16 ? 1 - fromCut / 0.16 : 0;
    const cx = w / 2;
    const cy = h / 2;

    if (idx === 0) {
      // ── the spine · a single line, drawn from the middle out
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#07070d");
      g.addColorStop(1, "#0d0a13");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      const r = ease(clamp01(p * 1.6));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = `rgba(231,185,114,${0.14 + 0.1 * Math.sin(p * 8)})`;
      ctx.lineWidth = 1;
      for (let k = 1; k <= 5; k++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, w * 0.12 * k * r, h * 0.055 * k * r, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(243,240,231,0.34)";
      ctx.font = `500 ${Math.max(9, w * 0.0092)}px "JetBrains Mono Variable", monospace`;
      ctx.fillText("PANTHEON · REEL 01", cx, h * 0.3);

      const line = "EVERY CLAIM CARRIES ITS RECEIPT";
      const shown = line.slice(0, Math.floor(line.length * clamp01(p * 1.9)));
      ctx.font = `400 ${Math.max(26, w * 0.042)}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = "#f6f2e8";
      ctx.fillText(shown, cx, h * 0.53);
      ctx.fillStyle = "#e7b972";
      ctx.fillText("▍", cx + Math.min(w * 0.42, ctx.measureText(shown).width / 2 + 14), h * 0.53);

      ctx.strokeStyle = "rgba(243,240,231,0.18)";
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.18 * r, h * 0.62);
      ctx.lineTo(cx + w * 0.18 * r, h * 0.62);
      ctx.stroke();
    }

    if (idx === 1) {
      // ── the orbits · a system drawing itself
      ctx.fillStyle = "#04060c";
      ctx.fillRect(0, 0, w, h);
      const base = Math.min(w, h) * 0.3;
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, base * 2.4);
      glow.addColorStop(0, "rgba(95,227,255,0.16)");
      glow.addColorStop(0.5, "rgba(144,112,255,0.07)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      for (let k = 0; k < 4; k++) {
        const rr = base * (0.42 + k * 0.24);
        const a0 = -Math.PI / 2 + p * (0.5 + k * 0.2);
        ctx.beginPath();
        ctx.arc(cx, cy, rr, a0, a0 + Math.PI * (1.2 + k * 0.16) * ease(clamp01(p * 1.5 - k * 0.1)));
        ctx.strokeStyle = k % 2 ? "rgba(144,112,255,0.55)" : "rgba(95,227,255,0.6)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + p * 1.1;
        const rr = base * (0.7 + 0.3 * Math.sin(p * 4 + k));
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr * 0.62;
        const ap = clamp01(p * 2 - k * 0.1);
        if (ap <= 0) continue;
        const dot = ctx.createRadialGradient(x, y, 0, x, y, 18 * ap);
        dot.addColorStop(0, `rgba(226,247,255,${ap})`);
        dot.addColorStop(1, "rgba(95,227,255,0)");
        ctx.fillStyle = dot;
        ctx.beginPath();
        ctx.arc(x, y, 18 * ap, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#eafaff";
        ctx.beginPath();
        ctx.arc(x, y, 2.2 * ap, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(226,247,255,0.5)";
      ctx.font = `400 ${Math.max(8, w * 0.0086)}px "JetBrains Mono Variable", monospace`;
      ctx.fillText("SIX ROOMS · ONE GRAPH · NO LOST THREADS", w * 0.055, h * 0.9);
    }

    if (idx === 2) {
      // ── the index · 308 techniques switch on
      ctx.fillStyle = "#0a0716";
      ctx.fillRect(0, 0, w, h);
      const cols = 26;
      const rows = 13;
      const gw = w * 0.72;
      const gh = h * 0.56;
      const x0 = (w - gw) / 2;
      const y0 = (h - gh) / 2 - h * 0.04;
      const on = ease(clamp01(p * 1.5));
      for (let rr = 0; rr < rows; rr++) {
        for (let c = 0; c < cols; c++) {
          const k = (rr * cols + c) / (rows * cols);
          const lit = k < on;
          const pulse = 0.4 + 0.6 * Math.abs(Math.sin(p * 7 + k * 11));
          ctx.beginPath();
          ctx.arc(x0 + (c / (cols - 1)) * gw, y0 + (rr / (rows - 1)) * gh, lit ? 1.9 : 1.3, 0, Math.PI * 2);
          ctx.fillStyle = lit ? `rgba(231,185,114,${0.3 + pulse * 0.7})` : "rgba(231,185,114,0.09)";
          ctx.fill();
        }
      }
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(243,240,231,0.45)";
      ctx.font = `400 ${Math.max(8, w * 0.0086)}px "JetBrains Mono Variable", monospace`;
      ctx.fillText("EVERY TECHNIQUE IN THE REPO, FILED", cx, h * 0.14);
      ctx.font = `300 ${Math.max(40, w * 0.1)}px "Geist Variable", sans-serif`;
      ctx.fillStyle = "#f6f2e8";
      ctx.fillText(String(Math.round(308 * on)), cx, h * 0.86);
      ctx.font = `400 ${Math.max(8, w * 0.0086)}px "JetBrains Mono Variable", monospace`;
      ctx.fillStyle = "rgba(231,185,114,0.75)";
      ctx.fillText("SKILLS · INDEXED", cx, h * 0.92);
    }

    if (idx === 3) {
      // ── the title · the wordmark, with light behind it
      const g = ctx.createLinearGradient(0, h, w, 0);
      g.addColorStop(0, "#1a1030");
      g.addColorStop(0.45, "#4a2a6b");
      g.addColorStop(0.75, "#a86a3c");
      g.addColorStop(1, "#2a1a10");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      const beam = ctx.createLinearGradient(w * 0.2, h, w * 0.8, 0);
      beam.addColorStop(0, "rgba(255,214,150,0)");
      beam.addColorStop(0.5, `rgba(255,214,150,${0.22 + 0.1 * Math.sin(p * 6)})`);
      beam.addColorStop(1, "rgba(255,214,150,0)");
      ctx.fillStyle = beam;
      ctx.fillRect(0, 0, w, h);

      const rise = ease(clamp01(p * 1.4));
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, h * 0.84);
      ctx.clip();
      ctx.textAlign = "center";
      ctx.font = `400 ${Math.max(52, w * 0.13)}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = `rgba(255,252,245,${0.35 + rise * 0.65})`;
      ctx.fillText("Pantheon", cx, h * 0.5 + (1 - rise) * h * 0.26);
      ctx.restore();

      ctx.textAlign = "center";
      ctx.font = `400 ${Math.max(9, w * 0.0092)}px "JetBrains Mono Variable", monospace`;
      ctx.fillStyle = `rgba(255,255,255,${0.3 + rise * 0.5})`;
      ctx.fillText("SIX ROOMS · ONE SPINE", cx, h * 0.62);
    }

    // light leak, cut flash, scanlines, vignette
    const leak = ctx.createRadialGradient(w * 0.88, h * 0.12, 0, w * 0.88, h * 0.12, w * 0.7);
    leak.addColorStop(0, "rgba(255,180,120,0.06)");
    leak.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = leak;
    ctx.fillRect(0, 0, w, h);

    if (cut > 0) {
      ctx.fillStyle = `rgba(255,255,255,${cut * 0.1})`;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.fillStyle = "rgba(0,0,0,0.14)";
    for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);

    // ── transport (written straight to the DOM, no re-render)
    const prog = T / DURATION;
    if (bar.current) bar.current.style.transform = `scaleX(${prog})`;
    if (knob.current) knob.current.style.left = `${prog * 100}%`;
    if (tc.current) {
      tc.current.textContent = `00:${String(Math.floor(T)).padStart(2, "0")}:${String(
        Math.floor((T % 1) * 24),
      ).padStart(2, "0")}`;
    }
    if (shotLabel.current) shotLabel.current.textContent = `0${idx + 1} / 04`;
    setShot((s) => (s === idx ? s : idx));
  }, { fps: 40 });

  const seekTo = (n: number) => {
    t.current = n * SHOT_LEN + 0.001;
    play("tick");
  };

  return (
    <div className={`film ${className ?? ""}`} ref={host}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="film__scan" aria-hidden="true" />
      <div className="film__vig" aria-hidden="true" />
      <span className="film__corner film__corner--tl" aria-hidden="true" />
      <span className="film__corner film__corner--tr" aria-hidden="true" />
      <span className="film__corner film__corner--bl" aria-hidden="true" />
      <span className="film__corner film__corner--br" aria-hidden="true" />

      <div className="film__hud">
        <span className="film__rec">
          <i className={isPlaying ? "is-live" : ""} /> rec
        </span>
        <span className="film__shot" ref={shotLabel}>01 / 04</span>
      </div>

      <div className="film__chapter">
        <span className="film__chno">0{shot + 1}</span>
        <h3 key={shot}>{CHAPTERS[shot]}</h3>
      </div>

      <div className="film__transport">
        <button
          type="button"
          className="film__btn"
          onClick={() => {
            playing.current = !playing.current;
            setIsPlaying(playing.current);
            play("click");
          }}
          aria-label={isPlaying ? "Pause film" : "Play film"}
        >
          {isPlaying ? <Pause size={12} /> : <Play size={12} />}
        </button>

        <span
          className="film__rail"
          role="slider"
          tabIndex={0}
          aria-label="Scrub film"
          aria-valuemin={0}
          aria-valuemax={DURATION}
          aria-valuenow={Math.round(t.current)}
          onPointerDown={(e) => {
            scrubbing.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            seekFromPointer(e);
          }}
          onPointerMove={(e) => {
            if (scrubbing.current) seekFromPointer(e);
          }}
          onPointerUp={() => { scrubbing.current = false; }}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") t.current = Math.min(DURATION - 0.1, t.current + 1);
            if (e.key === "ArrowLeft") t.current = Math.max(0, t.current - 1);
          }}
        >
          <span className="film__fill" ref={bar} />
          <span className="film__knob" ref={knob} />
          {CHAPTERS.map((c, n) => (
            <i key={c} className="film__cue" style={{ left: `${(n / 4) * 100}%` }} />
          ))}
        </span>

        <span className="film__tc" ref={tc}>00:00:00</span>

        <div className="film__chapters">
          {CHAPTERS.map((c, n) => (
            <button
              key={c}
              type="button"
              className={`film__chip ${shot === n ? "is-on" : ""}`}
              onClick={() => seekTo(n)}
              onPointerEnter={() => play("hover")}
            >
              <i>{String(n + 1).padStart(2, "0")}</i> {c}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="film__btn film__btn--snd"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? "Unmute film" : "Mute film"}
        >
          {muted ? <VolumeX size={12} /> : <Volume2 size={12} />}
        </button>
      </div>
    </div>
  );
}
