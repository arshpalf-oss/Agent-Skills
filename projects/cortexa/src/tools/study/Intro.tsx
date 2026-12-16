import { useEffect, useRef } from "react";
import gsap from "gsap";

/** Entrance after easylog: a counter climbs while a zoomed, pixelated paper desk sharpens and settles. The art is drawn once on a canvas. */
export function Intro({ onReveal, onDone, variant = "paper" }: { onReveal: () => void; onDone: () => void; variant?: "paper" | "kronos" }) {
  const wrap = useRef<HTMLDivElement>(null);
  const cvs = useRef<HTMLCanvasElement>(null);
  const num = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = cvs.current!, root = wrap.current!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = (el.width = Math.round(root.clientWidth * dpr)), H = (el.height = Math.round(root.clientHeight * dpr));
    const ctx = el.getContext("2d")!;
    // the scene: a grid of paper tiles with a dial, bars and three highlighted lines
    const scene = document.createElement("canvas"); scene.width = W; scene.height = H;
    const s = scene.getContext("2d")!;
    if (variant === "kronos") {
    const bg = "#09090b";
    s.fillStyle = bg; s.fillRect(0, 0, W, H);
    const m = Math.min(W, H), cx = W / 2, cy = H / 2, R = m * 0.3;
    // faint month grid behind the dial
    const gw = W * 0.82, gh = H * 0.7, gx = (W - gw) / 2, gy = (H - gh) / 2, cols = 7, rows = 5, gg = m * 0.012;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const w = (gw - gg * (cols - 1)) / cols, h = (gh - gg * (rows - 1)) / rows, x = gx + c * (w + gg), y = gy + r * (h + gg);
      s.fillStyle = r === 2 && c === 3 ? "rgba(249,115,22,.22)" : "#141417"; s.beginPath(); s.roundRect(x, y, w, h, m * 0.012); s.fill();
    }
    s.fillStyle = bg; s.beginPath(); s.arc(cx, cy, R * 1.28, 0, 7); s.fill();
    s.strokeStyle = "#27272a"; s.lineWidth = m * 0.004; s.beginPath(); s.arc(cx, cy, R * 1.28, 0, 7); s.stroke();
    for (let k = 0; k < 60; k++) {
      const a = (k / 60) * Math.PI * 2 - Math.PI / 2, r1 = R * (k % 5 ? 1.02 : 0.96), r2 = R * 1.12;
      s.strokeStyle = k < 22 ? "#f97316" : k % 5 ? "#3f3f46" : "#a1a1aa"; s.lineWidth = m * (k % 5 ? 0.0035 : 0.007); s.lineCap = "round";
      s.beginPath(); s.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); s.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); s.stroke();
    }
    s.strokeStyle = "#fafafa"; s.lineWidth = m * 0.008; const ha = -Math.PI / 2 + 0.9; s.beginPath(); s.moveTo(cx, cy); s.lineTo(cx + Math.cos(ha) * R * 0.55, cy + Math.sin(ha) * R * 0.55); s.stroke();
    s.strokeStyle = "#f97316"; s.lineWidth = m * 0.005; const ma = -Math.PI / 2 + 3.5; s.beginPath(); s.moveTo(cx, cy); s.lineTo(cx + Math.cos(ma) * R * 0.85, cy + Math.sin(ma) * R * 0.85); s.stroke();
    s.fillStyle = "#f97316"; s.beginPath(); s.arc(cx, cy, m * 0.012, 0, 7); s.fill();
    s.fillStyle = "#fafafa"; s.font = `400 ${m * 0.085}px "Instrument Serif",serif`; s.textAlign = "center"; s.fillText("Kronos", cx, cy + R * 0.42); s.textAlign = "start";
    } else {
    s.fillStyle = "#e7e5e0"; s.fillRect(0, 0, W, H);
    const S = Math.min(W, H * 1.15) * 0.82, ox = (W - S) / 2, oy = (H - S * 0.72) / 2, g = S * 0.03, c = (S - g * 2) / 3;
    const rr = (x: number, y: number, w: number, h: number, r: number) => { s.beginPath(); s.roundRect(x, y, w, h, r); };
    const tiles: [number, number, number, number][] = [[0, 0, 1, 1], [1, 0, 2, 1], [0, 1, 1, 1], [1, 1, 1, 1], [2, 1, 1, 1]];
    tiles.forEach(([cx, cy, cw], i) => {
      const x = ox + cx * (c + g), y = oy + cy * (c * 0.7 + g), w = cw * c + (cw - 1) * g, h = c * 0.7;
      s.save(); s.shadowColor = "rgba(40,34,20,.28)"; s.shadowBlur = c * 0.12; s.shadowOffsetY = c * 0.05; s.fillStyle = "#f8f7f4"; rr(x, y, w, h, c * 0.12); s.fill(); s.restore();
      s.fillStyle = "#2b36ff"; s.beginPath(); s.arc(x + c * 0.09, y + c * 0.09, c * 0.014, 0, 7); s.fill();
      if (i === 2) { for (let k = 0; k < 60; k++) { const a = (k / 60) * Math.PI * 2 - Math.PI / 2, r1 = c * 0.2, r2 = c * (k % 5 ? 0.235 : 0.25); s.strokeStyle = k < 18 ? "#2b36ff" : "rgba(20,20,22,.2)"; s.lineWidth = c * 0.006; s.beginPath(); s.moveTo(x + w / 2 + Math.cos(a) * r1, y + h / 2 + Math.sin(a) * r1); s.lineTo(x + w / 2 + Math.cos(a) * r2, y + h / 2 + Math.sin(a) * r2); s.stroke(); } }
      else if (i === 3) { [0.6, 0.85, 0.45, 0.95, 0.7, 0.35, 0.8].forEach((v, k) => { s.fillStyle = k === 6 ? "#2b36ff" : "rgba(20,20,22,.85)"; rr(x + w * 0.14 + k * w * 0.1, y + h * 0.88 - v * h * 0.55, w * 0.06, v * h * 0.55, c * 0.02); s.fill(); }); }
      else if (i === 1) { const cols = ["rgba(196,69,58,.35)", "rgba(222,176,40,.5)", "rgba(43,54,255,.2)"]; cols.forEach((col, k) => { s.fillStyle = col; rr(x + w * 0.07, y + h * (0.28 + k * 0.22), w * (0.86 - k * 0.2), h * 0.15, c * 0.02); s.fill(); s.fillStyle = "rgba(20,20,22,.6)"; rr(x + w * 0.1, y + h * (0.32 + k * 0.22), w * (0.5 - k * 0.08), h * 0.05, c * 0.01); s.fill(); }); }
      else if (i === 0) { s.fillStyle = "#141416"; s.font = `300 ${c * 0.36}px "Geist Variable",sans-serif`; s.fillText("07", x + c * 0.09, y + h * 0.72); }
      else if (i === 4) { s.fillStyle = "#141416"; s.beginPath(); s.arc(x + w * 0.3, y + h * 0.58, c * 0.09, 0, 7); s.fill(); }
    });
    }
    const small = document.createElement("canvas"); const sc = small.getContext("2d")!;
    const draw = (zoom: number, block: number) => {
      const bs = Math.max(1, Math.round(block * dpr)), sw = Math.ceil(W / bs), sh = Math.ceil(H / bs);
      small.width = sw; small.height = sh; sc.imageSmoothingEnabled = true; sc.fillStyle = variant === "kronos" ? "#09090b" : "#e7e5e0"; sc.fillRect(0, 0, sw, sh);
      sc.drawImage(scene, (W - W * zoom) / 2 / bs, (H - H * zoom) / 2 / bs, (W * zoom) / bs, (H * zoom) / bs);
      ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, W, H); ctx.drawImage(small, 0, 0, sw, sh, 0, 0, sw * bs, sh * bs);
    };
    const st = { zoom: 2.6, lb: 6, n: 0 };
    const paint = () => { draw(st.zoom, 2 ** st.lb); if (num.current) num.current.textContent = String(Math.round(st.n)).padStart(2, "0"); };
    paint();
    let cancelled = false;
    const ctxg = gsap.context(() => {
      gsap.to(st, { n: 90, duration: 1.1, ease: "power1.out", onUpdate: paint }); // stands in for loading: nothing real is fetched
      Promise.all([document.fonts.load('300 1em "Geist Variable"'), document.fonts.load('400 1em "Instrument Serif"')]).catch(() => undefined).then(() => {
        if (cancelled) return;
        const tl = gsap.timeline({ delay: 0.9, onUpdate: paint });
        tl.to(st, { n: 100, duration: 0.8, ease: "power1.out" }, 0)
          .to(st, { zoom: 1, duration: 0.9, ease: "expo.out" }, 0)
          .to(st, { lb: 0, duration: 1.0, ease: "none" }, 0)
          .to(root.querySelector(".sd-count,.kr-count"), { opacity: 0, duration: 0.4, ease: "power1.in" }, 0.85)
          .call(onReveal, undefined, 1.0)
          .to(root, { opacity: 0, duration: 0.5, ease: "power1.out" }, 1.05)
          .call(onDone, undefined, 1.6);
      });
    }, root);
    return () => { cancelled = true; ctxg.revert(); };
  }, [onReveal, onDone, variant]);

  return (
    <div className={variant === "kronos" ? "kr-intro" : "sd-intro"} ref={wrap} aria-hidden="true">
      <canvas ref={cvs} />
      <p className={variant === "kronos" ? "kr-count" : "sd-count"}><span ref={num}>00</span><small>%</small></p>
    </div>
  );
}
