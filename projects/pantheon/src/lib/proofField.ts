/**
 * The Scout proof field — a bare log of evidence with moss painted over it.
 * Kept out of the React file so it can be rendered headlessly for visual checks
 * (scripts/render-field.ts).
 */

const mulberry32 = (seed: number) => {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export type Geometry = {
  w: number;
  h: number;
  spine: (x: number) => number;
  thick: (x: number) => number;
  nodes: { x: number; y: number }[];
};

const NODE_F = [0.13, 0.29, 0.44, 0.6, 0.76];

export function geometry(w: number, h: number): Geometry {
  const cy = h * 0.64;
  const base = h * 0.23;
  const spine = (x: number) =>
    cy +
    Math.sin(x * 0.0019 + 0.4) * (h * 0.045) +
    Math.sin(x * 0.00068 + 1.9) * (h * 0.072) +
    Math.sin(x * 0.0041 + 2.2) * (h * 0.01);
  const thick = (x: number) => {
    const t = x / w;
    const taper = 1.1 - 0.34 * t;
    const swell = 1 + 0.17 * Math.exp(-Math.pow((t - 0.57) / 0.13, 2));
    const lump = 1 + 0.06 * Math.sin(x * 0.0021 + 3.1) + 0.04 * Math.sin(x * 0.0067);
    return base * (0.84 + 0.22 * Math.sin(x * 0.0016 + 2.1)) * taper * swell * lump;
  };
  return {
    w,
    h,
    spine,
    thick,
    nodes: NODE_F.map((f) => ({ x: f * w, y: spine(f * w) })),
  };
}

const BARE_LO = [40, 27, 18];
const BARE_MID = [120, 86, 58];
const BARE_HI = [199, 158, 114];
const MOSS_LO = [34, 50, 24];
const MOSS_MID = [116, 154, 70];
const MOSS_HI = [196, 226, 128];

const mix = (a: number[], b: number[], t: number) =>
  `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(
    a[2] + (b[2] - a[2]) * t,
  )})`;

/** paints the whole log shape — bare wood or mossy — into a context sized w × h */
export function paint(ctx: CanvasRenderingContext2D, g: Geometry, mode: "bare" | "moss") {
  const { w, h } = g;
  const rnd = mulberry32(20261208);
  const lo = BARE_LO;
  const mid = BARE_MID;
  const hi = BARE_HI;

  ctx.clearRect(0, 0, w, h);

  // ── silhouette: spine, swollen once, tapering to the right
  const outline = () => {
    ctx.beginPath();
    for (let x = -6; x <= w + 6; x += 4) ctx.lineTo(x, g.spine(x) - g.thick(x));
    for (let x = w + 6; x >= -6; x -= 4)
      ctx.lineTo(x, Math.max(g.spine(x) + g.thick(x) * 0.94 + g.h * 0.05, g.h + 6));
    ctx.closePath();
  };
  outline();
  const body = ctx.createLinearGradient(0, g.spine(w / 2) - g.thick(w / 2), 0, g.spine(w / 2) + g.thick(w / 2));
  body.addColorStop(0, "rgb(150,111,77)");
  body.addColorStop(0.26, "rgb(116,82,55)");
  body.addColorStop(0.62, "rgb(84,57,37)");
  body.addColorStop(1, "rgb(43,28,18)");
  ctx.fillStyle = body;
  ctx.fill();

  // ── long grain bands
  const BANDS = 26;
  for (let k = 0; k < BANDS; k++) {
    const f = (k / (BANDS - 1)) * 2 - 1;
    const off = f * (0.9 + rnd() * 0.1);
    ctx.beginPath();
    let broken = false;
    for (let x = -6; x <= w + 6; x += 5) {
      // grain wanders and sometimes stops (knots, cracks)
      if (rnd() < 0.006) broken = true;
      if (rnd() < 0.03) broken = false;
      const wob =
        Math.sin(x * 0.0034 + k * 1.31) * 0.055 +
        Math.sin(x * 0.0091 + k * 0.7) * 0.018 +
        Math.sin(x * 0.0009 + k * 2.2) * 0.04;
      const y = g.spine(x) + (off + wob) * g.thick(x) * 0.95;
      if (broken) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    const t = (f + 1) / 2;
    const col = t < 0.5 ? mix(lo, mid, t * 1.9) : mix(mid, hi, (t - 0.5) * 1.5 * (0.35 + rnd() * 0.8));
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.2 + rnd() * 0.34;
    ctx.lineWidth = 1 + rnd() * 2.6;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // ── short bark ridges, denser toward the underside
  const ridges = 520;
  for (let i = 0; i < ridges; i++) {
    const x = rnd() * w;
    const f = rnd() * 2 - 1;
    const y = g.spine(x) + f * g.thick(x) * 0.93;
    const len = 6 + rnd() * 26;
    const slope = (rnd() - 0.5) * 0.14 + 0.02 * Math.sin(x * 0.004);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + len * slope);
    ctx.strokeStyle =
      rnd() > 0.55 ? "rgba(30,20,12,0.32)" : "rgba(214,178,132,0.2)";
    ctx.lineWidth = 0.7 + rnd() * 1.5;
    ctx.stroke();
  }

  // ── crevices: a few dark splits, not concentric targets
  for (const kx of [0.19, 0.41, 0.63, 0.77]) {
    const cx = kx * w;
    const top = g.spine(cx) - g.thick(cx) * 0.55;
    const len = g.thick(cx) * (0.45 + rnd() * 0.3);
    ctx.beginPath();
    ctx.moveTo(cx, top);
    for (let i = 1; i <= 8; i++) {
      ctx.lineTo(cx + Math.sin(i * 1.3 + kx * 9) * 7, top + (len * i) / 8);
    }
    ctx.strokeStyle = "rgba(36,22,12,0.3)";
    ctx.lineWidth = 1.8 + rnd() * 1.6;
    ctx.stroke();
    // a lit edge on one side of the split
    ctx.beginPath();
    ctx.moveTo(cx + 2.5, top);
    for (let i = 1; i <= 8; i++) {
      ctx.lineTo(cx + 2.5 + Math.sin(i * 1.3 + kx * 9) * 7, top + (len * i) / 8);
    }
    ctx.strokeStyle = "rgba(232,196,150,0.16)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // ── form shading: warm light on the crown, depth underneath
  outline();
  const shade = ctx.createLinearGradient(0, g.spine(w / 2) - g.thick(w / 2), 0, g.spine(w / 2) + g.thick(w / 2));
  shade.addColorStop(0, "rgba(255,236,205,0.22)");
  shade.addColorStop(0.42, "rgba(0,0,0,0)");
  shade.addColorStop(1, "rgba(0,0,0,0.42)");
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.restore();

  // ── rim light, broken in places
  for (let x = -6; x <= w + 6; x += 3) {
    const seg = Math.sin(x * 0.006 + 1.2);
    if (seg < -0.55) continue;
    const y = g.spine(x) - g.thick(x) * 0.985;
    const y2 = g.spine(x + 3) - g.thick(x + 3) * 0.985;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 3, y2);
    ctx.strokeStyle = "rgba(255,255,255,0.36)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // ── speckle / grit
  const dots = 1400;
  for (let i = 0; i < dots; i++) {
    const x = rnd() * w;
    const spread = (rnd() * 2 - 1) * g.thick(x) * 0.94;
    const y = g.spine(x) + spread;
    const t = (spread / g.thick(x) + 1) / 2;
    ctx.fillStyle = t < 0.5 ? "rgba(58,40,26,0.45)" : "rgba(206,168,124,0.3)";
    ctx.fillRect(x, y, 1.3, 1.3);
  }

  if (mode === "moss") {
    // ── the moss mass: a feathering band along the crown, clipped to the log
    ctx.save();
    outline();
    ctx.clip();
    for (let x = -6; x <= w + 6; x += 10) {
      const top = g.spine(x) - g.thick(x);
      const bottom = g.spine(x) - g.thick(x) * 0.1;
      const sway = 0.5 + 0.5 * Math.sin(x * 0.0037 + 1.1);
      const grad = ctx.createLinearGradient(0, top, 0, bottom);
      grad.addColorStop(0, `rgba(128,170,76,${0.78 + 0.16 * sway})`);
      grad.addColorStop(0.38, `rgba(94,134,56,${0.5 + 0.16 * sway})`);
      grad.addColorStop(1, "rgba(70,102,44,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(x, top - 2, 11, bottom - top + 2);
    }
    ctx.restore();

    // ── lichen: clustered clumps along the crown, not a flood
    ctx.save();
    outline();
    ctx.clip();
    const clumps = 18;
    for (let c = 0; c < clumps; c++) {
      const cx = rnd() * w;
      const up = 0.58 + rnd() * 0.4;
      const cy = g.spine(cx) - g.thick(cx) * up;
      const spread = 26 + rnd() * 62;
      const count = 16 + Math.floor(rnd() * 34);
      for (let i = 0; i < count; i++) {
        const a = rnd() * Math.PI * 2;
        const rad = Math.pow(rnd(), 0.6) * spread;
        const x = cx + Math.cos(a) * rad * 1.5;
        const y = cy + Math.sin(a) * rad * 0.42;
        const r = 1 + Math.pow(rnd(), 1.6) * 4.6;
        const gr = rnd();
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle =
          gr > 0.9
            ? "rgba(230,250,168,0.9)"
            : gr > 0.55
              ? "rgba(158,202,98,0.8)"
              : "rgba(98,140,56,0.72)";
        ctx.fill();
      }
    }
    // pale lichen patches
    for (let i = 0; i < 9; i++) {
      const x = rnd() * w;
      const y = g.spine(x) - g.thick(x) * (0.3 + rnd() * 0.6);
      ctx.beginPath();
      ctx.ellipse(x, y, 14 + rnd() * 30, 5 + rnd() * 9, rnd() * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(206,232,158,${0.1 + rnd() * 0.14})`;
      ctx.fill();
    }
    // trailing moss hanging off the underside
    for (let i = 0; i < 120; i++) {
      const x = rnd() * w;
      const y = g.spine(x) + g.thick(x) * (0.8 + rnd() * 0.3);
      ctx.beginPath();
      ctx.arc(x, y, 0.8 + rnd() * 2.4, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(96,130,58,${0.3 + rnd() * 0.4})`;
      ctx.fill();
    }

    ctx.restore();

    // ── the luminous proof nodes
    g.nodes.forEach((n) => {
      const glow = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, 46);
      glow.addColorStop(0, "rgba(214,255,120,0.85)");
      glow.addColorStop(0.32, "rgba(180,236,96,0.42)");
      glow.addColorStop(1, "rgba(150,220,80,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(n.x, n.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.fill();
    });
  } else {
    g.nodes.forEach((n) => {
      ctx.beginPath();
      ctx.arc(n.x, n.y, 4.4, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,255,255,0.42)";
      ctx.lineWidth = 1.1;
      ctx.stroke();
    });
  }
}
