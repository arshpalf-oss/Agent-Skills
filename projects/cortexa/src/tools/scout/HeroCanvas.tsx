import { useEffect, useRef, type MutableRefObject } from "react";

/** Intro state tweened by GSAP in ScoutWindow; read every frame here. */
export type Intro = { zoom: number; pixel: number };

const RADIUS = 200; // design px; the cursor "reads" the case file inside this circle
const FADE = 1.1; // seconds for a stamp to fade
const DPR = () => Math.min(window.devicePixelRatio || 1, 2);

type Card = { x: number; y: number; w: number; h: number; rot: number; head: string; body: string[]; tag: string };

/** Paints the case file. `reveal` = the readable version (ink, marks, stamp); otherwise a faded, redacted look. */
function paint(g: CanvasRenderingContext2D, W: number, H: number, u: number, reveal: boolean) {
  const narrow = W < 700;
  const cx = narrow ? W * 0.5 : W * 0.38, cy = narrow ? H * 0.5 : H * 0.66;
  const cw = 320 * u, ch = 214 * u;
  const cards: Card[] = [
    { x: cx - 450 * u, y: cy - 10 * u, w: cw, h: ch, rot: -0.1, tag: "CLAIM", head: "“More money always means higher prices.”", body: ["Said in a lecture", "Needs a source"] },
    { x: cx - 150 * u, y: cy - 80 * u, w: cw, h: ch, rot: 0.05, tag: "SOURCE 02", head: "econ-textbook.example", body: ["Quantity theory of money", "Credibility 88"] },
    { x: cx + 140 * u, y: cy + 0 * u, w: cw, h: ch, rot: -0.04, tag: "VERDICT", head: "Misleading", body: ["Depends on output", "and demand for money"] },
  ];
  const pins = cards.map((c) => ({ x: c.x + c.w / 2 + Math.sin(c.rot) * 0, y: c.y + 14 * u }));

  // string behind cards
  g.save();
  g.strokeStyle = reveal ? "#e5322d" : "rgba(229,50,45,.35)";
  g.lineWidth = Math.max(1.5, 2.4 * u);
  g.beginPath();
  g.moveTo(pins[0].x, pins[0].y);
  g.quadraticCurveTo((pins[0].x + pins[1].x) / 2, Math.min(pins[0].y, pins[1].y) + 170 * u, pins[1].x, pins[1].y);
  g.quadraticCurveTo((pins[1].x + pins[2].x) / 2, Math.min(pins[1].y, pins[2].y) + 190 * u, pins[2].x, pins[2].y);
  g.stroke();
  g.restore();

  for (const c of cards) {
    g.save();
    g.translate(c.x + c.w / 2, c.y + c.h / 2);
    g.rotate(c.rot);
    g.translate(-c.w / 2, -c.h / 2);
    g.shadowColor = "rgba(8,30,60,.28)";
    g.shadowBlur = 38 * u;
    g.shadowOffsetY = 18 * u;
    g.fillStyle = reveal ? "#fbfaf4" : "rgba(255,255,255,.62)";
    g.beginPath();
    g.roundRect(0, 0, c.w, c.h, 16 * u);
    g.fill();
    g.shadowColor = "transparent";
    // tag
    g.fillStyle = reveal ? "#17242b" : "rgba(23,36,43,.35)";
    g.font = `500 ${12 * u}px "Instrument Sans Variable", "Instrument Sans", sans-serif`;
    g.fillText(c.tag, 24 * u, 38 * u);
    if (reveal) {
      g.fillStyle = "#17242b";
      g.font = `italic 400 ${30 * u}px "Instrument Serif", serif`;
      wrap(g, c.head, 24 * u, 82 * u, c.w - 48 * u, 33 * u);
      g.font = `500 ${14 * u}px "Instrument Sans Variable", "Instrument Sans", sans-serif`;
      g.fillStyle = "rgba(23,36,43,.7)";
      c.body.forEach((t, i) => g.fillText(t, 24 * u, c.h - 54 * u + i * 20 * u));
      if (c.tag === "VERDICT") {
        g.save();
        g.translate(c.w - 92 * u, c.h - 66 * u);
        g.rotate(-0.22);
        g.strokeStyle = "#e5322d";
        g.fillStyle = "#e5322d";
        g.lineWidth = 3 * u;
        g.strokeRect(-62 * u, -20 * u, 124 * u, 40 * u);
        g.font = `500 ${18 * u}px "Instrument Sans Variable", "Instrument Sans", sans-serif`;
        g.textAlign = "center";
        g.fillText("CHECKED", 0, 6 * u);
        g.restore();
      }
    } else {
      g.fillStyle = "rgba(23,36,43,.14)";
      [150, 120, 96, 64].forEach((w, i) => g.fillRect(24 * u, (74 + i * 26) * u, Math.min(w * 2, c.w - 48) * u * 0.9, 10 * u));
    }
    g.restore();
    // pin
    const p = pins[cards.indexOf(c)];
    g.fillStyle = reveal ? "#e5322d" : "rgba(229,50,45,.5)";
    g.beginPath(); g.arc(p.x, p.y, 8 * u, 0, 7); g.fill();
    g.fillStyle = "rgba(255,255,255,.7)";
    g.beginPath(); g.arc(p.x - 2.5 * u, p.y - 2.5 * u, 2.4 * u, 0, 7); g.fill();
  }
}

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
  let line = "";
  let yy = y;
  for (const w of text.split(" ")) {
    const t = line ? `${line} ${w}` : w;
    if (g.measureText(t).width > maxW && line) { g.fillText(line, x, yy); line = w; yy += lh; } else line = t;
  }
  g.fillText(line, x, yy);
}

/** Full-screen canvas: the case file zooms and un-pixelates in, and the cursor reveals the readable layer, which fades after ~1s. */
export function HeroCanvas({ intro, run, reduced }: { intro: MutableRefObject<Intro>; run: boolean; reduced: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const live = useRef(run);
  live.current = run;

  useEffect(() => {
    const c = cv.current!;
    const ctx = c.getContext("2d")!;
    const base = document.createElement("canvas"), rev = document.createElement("canvas"), scene = document.createElement("canvas"), small = document.createElement("canvas"), mask = document.createElement("canvas"), brush = document.createElement("canvas");
    const touch = matchMedia("(hover: none)").matches;
    let W = 0, H = 0, u = 1, dpr = 1, raf = 0, ready = false, ox = 0, oy = 0;
    const stamps: { x: number; y: number; s: number; born: number }[] = [];
    let px = 0, py = 0, lx = 0, ly = 0, has = false, travel = 0, moved = false, lastMove = 0, inside = false, lastRest = 0;

    const size = () => {
      const r = c.getBoundingClientRect();
      W = r.width; H = r.height; dpr = DPR();
      u = W < 700 ? W / 1000 : Math.min(W / 1440, H / 760) * 1.12;
      ox = W < 700 ? W * 0.5 : W * 0.38; oy = W < 700 ? H * 0.5 : H * 0.66;
      for (const k of [c, base, rev, scene]) { k.width = Math.round(W * dpr); k.height = Math.round(H * dpr); }
      mask.width = Math.round(W / 2); mask.height = Math.round(H / 2);
      const rr = Math.round(RADIUS * u * 0.5);
      brush.width = brush.height = rr * 2;
      const b = brush.getContext("2d")!;
      const gr = b.createRadialGradient(rr, rr, 0, rr, rr, rr);
      gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.45, "rgba(0,0,0,.85)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      b.clearRect(0, 0, rr * 2, rr * 2); b.fillStyle = gr; b.fillRect(0, 0, rr * 2, rr * 2);
      for (const [k, r2] of [[base, false], [rev, true]] as const) {
        const g = k.getContext("2d")!;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, W, H);
        paint(g, W, H, u, r2);
      }
    };
    const start = () => { size(); ready = true; };
    void Promise.all([
      document.fonts.load('italic 400 1em "Instrument Serif"'),
      document.fonts.load('500 1em "Instrument Sans Variable"'),
    ]).catch(() => undefined).then(start);
    const ro = new ResizeObserver(() => ready && size());
    ro.observe(c);

    const onMove = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      px = e.clientX - r.left; py = e.clientY - r.top;
      if (!has || !inside) { lx = px; ly = py; has = true; travel = 0; }
      inside = true; moved = true; lastMove = performance.now();
    };
    const onOut = (e: MouseEvent) => { if (!e.relatedTarget) inside = false; };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("mouseout", onOut);

    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (!live.current || !ready || !W) return;
      const now = t / 1000;
      const R = RADIUS * u, step = R * 0.12;
      if (moved && inside) {
        const dx = px - lx, dy = py - ly, dist = Math.hypot(dx, dy);
        if (dist > 0) {
          for (let d = step - travel; d <= dist; d += step) stamps.push({ x: lx + (dx * d) / dist, y: ly + (dy * d) / dist, s: 0.5, born: now });
          travel = (travel + dist) % step;
        }
        lx = px; ly = py; moved = false;
      } else if (inside && has && t - lastMove > 50 && t - lastRest > 50) {
        stamps.push({ x: px, y: py, s: 0.25, born: now }); lastRest = t;
      }
      // scene = base + revealed layer through the mask
      const g = scene.getContext("2d")!;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = "source-over";
      g.clearRect(0, 0, scene.width, scene.height);
      g.drawImage(base, 0, 0);
      if (touch || reduced) g.drawImage(rev, 0, 0);
      else if (stamps.length) {
        const mg = mask.getContext("2d")!;
        mg.clearRect(0, 0, mask.width, mask.height);
        const rr = brush.width / 2;
        for (let i = stamps.length - 1; i >= 0; i--) {
          const s = stamps[i], a = s.s * Math.exp(-(now - s.born) / FADE);
          if (a < 0.004) { stamps.splice(i, 1); continue; }
          mg.globalAlpha = a;
          mg.drawImage(brush, s.x * 0.5 - rr, s.y * 0.5 - rr);
        }
        mg.globalAlpha = 1;
        const lay = small; // reuse as temp at full size
        if (lay.width !== scene.width) { lay.width = scene.width; lay.height = scene.height; }
        const lg = lay.getContext("2d")!;
        lg.globalCompositeOperation = "source-over";
        lg.clearRect(0, 0, lay.width, lay.height);
        lg.drawImage(rev, 0, 0);
        lg.globalCompositeOperation = "destination-in";
        lg.drawImage(mask, 0, 0, lay.width, lay.height);
        lg.globalCompositeOperation = "source-over";
        g.drawImage(lay, 0, 0);
      }
      // output with zoom + pixelation
      const { zoom, pixel } = intro.current;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.save();
      ctx.translate(ox * dpr, oy * dpr);
      ctx.scale(zoom, zoom);
      ctx.translate(-ox * dpr, -oy * dpr);
      if (pixel > 1.05) {
        const pw = Math.max(1, Math.round(c.width / (pixel * dpr))), ph = Math.max(1, Math.round(c.height / (pixel * dpr)));
        const t2 = tmp(pw, ph);
        t2.getContext("2d")!.clearRect(0, 0, pw, ph);
        t2.getContext("2d")!.drawImage(scene, 0, 0, pw, ph);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(t2, 0, 0, c.width, c.height);
      } else { ctx.imageSmoothingEnabled = true; ctx.drawImage(scene, 0, 0); }
      ctx.restore();
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener("pointermove", onMove); window.removeEventListener("mouseout", onOut); };
  }, [intro, reduced]);

  return <canvas ref={cv} className="sc-hero-cv" style={{ display: run ? "block" : "none" }} aria-hidden="true" />;
}

let _tmp: HTMLCanvasElement | null = null;
function tmp(w: number, h: number) {
  _tmp ??= document.createElement("canvas");
  if (_tmp.width !== w || _tmp.height !== h) { _tmp.width = w; _tmp.height = h; }
  return _tmp;
}
