import { useEffect, useRef } from "react";

/**
 * Ordered-dither atmosphere layer.
 * Technique from the `dither-background` skill: near-black base, enlarged
 * square cells, 4×4 Bayer thresholding, broad organic masses, vignetted.
 * Runs on a tiny buffer canvas scaled up with pixelated rendering.
 */
const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

export function DitherField({ cell = 5 }: { cell?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let t = 0;
    let cols = 0;
    let rows = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.ceil(window.innerWidth / cell);
      const h = Math.ceil(window.innerHeight / cell);
      cols = w;
      rows = h;
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      canvas.style.imageRendering = "pixelated";
    };

    const field = (x: number, y: number, time: number) => {
      const nx = x / cols;
      const ny = y / rows;
      // broad organic masses, no TV noise
      const a = Math.sin(nx * 3.1 + time * 0.11) * Math.cos(ny * 2.4 - time * 0.07);
      const b = Math.sin((nx + ny) * 5.2 - time * 0.05) * 0.5;
      const c = Math.cos(nx * 8.4 - ny * 6.1 + time * 0.09) * 0.28;
      let v = 0.5 + (a * 0.34 + b * 0.22 + c);
      // off-axis vignette so the bright mass sits centre-left
      const dx = (nx - 0.32) * 1.25;
      const dy = (ny - 0.28) * 1.1;
      const vig = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) * 1.45);
      v *= vig;
      return Math.max(0, Math.min(1, v));
    };

    const draw = () => {
      if (!reduce) t += 0.016;
      const img = ctx.createImageData(cols, rows);
      const data = img.data;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const v = field(x, y, t);
          const threshold = (BAYER4[y & 3][x & 3] + 0.5) / 16;
          // quantise to a 5-step grey ramp through ordered thresholding
          const step = Math.floor(v * 5 + threshold);
          const g = Math.max(0, Math.min(4, step));
          const lum = g === 0 ? 6 : g === 1 ? 14 : g === 2 ? 26 : g === 3 ? 42 : 62;
          const i = (y * cols + x) * 4;
          data[i] = lum;
          data[i + 1] = lum;
          data[i + 2] = Math.min(255, lum + 6);
          data[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      raf = window.setTimeout(() => {
        raf = requestAnimationFrame(draw);
      }, 90) as unknown as number;
    };

    resize();
    draw();
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(raf);
    };
  }, [cell]);

  return (
    <div className="bg-dither" aria-hidden="true">
      <canvas ref={ref} style={{ display: "block", opacity: 0.55 }} />
    </div>
  );
}
