/**
 * Graphics tiers. Start from what the machine looks like, then a governor drops the tier if frames run long.
 * The user can also force a tier from the top bar. Nothing here ever goes back up on its own (avoids flip-flopping).
 */
export type Tier = "low" | "med" | "high";
export type Mode = "auto" | Tier;

export const TIER_CFG: Record<Tier, { dpr: number; points: number; dust: number; extras: boolean; fps: number; aa: boolean }> = {
  low: { dpr: 1.25, points: 3600, dust: 600, extras: true, fps: 60, aa: false },
  med: { dpr: 1.5, points: 6000, dust: 1100, extras: true, fps: 60, aa: true },
  high: { dpr: 1.75, points: 6000, dust: 1400, extras: true, fps: 60, aa: true },
};

function detect(): Tier {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency || 4;
  const mem = nav.deviceMemory ?? 8;
  let soft = false;
  try {
    const gl = document.createElement("canvas").getContext("webgl");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    const r = ext ? String(gl!.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
    soft = /swiftshader|llvmpipe|software|basic render/i.test(r);
  } catch { /* no webgl info: assume ok */ }
  if (soft || innerWidth < 800 || cores <= 4 || mem <= 4 || matchMedia("(prefers-reduced-motion: reduce)").matches) return "low";
  if (cores <= 8 || mem <= 8) return "med";
  return "high";
}

let mode: Mode = "auto";
let tier: Tier = detect();
try {
  const saved = localStorage.getItem("axiom-gfx") as Mode | null;
  if (saved === "low" || saved === "med" || saved === "high") { mode = saved; tier = saved; }
} catch { /* storage blocked */ }

const subs = new Set<(t: Tier, m: Mode) => void>();
const apply = () => {
  document.documentElement.dataset.q = tier;
  subs.forEach((f) => f(tier, mode));
};
export const quality = {
  tier: () => tier,
  mode: () => mode,
  subscribe: (f: (t: Tier, m: Mode) => void) => (subs.add(f), () => void subs.delete(f)),
  /** user choice from the HUD or shell */
  setMode(m: Mode) {
    mode = m;
    if (m !== "auto") tier = m; else tier = detect();
    try { m === "auto" ? localStorage.removeItem("axiom-gfx") : localStorage.setItem("axiom-gfx", m); } catch { /* ignore */ }
    apply();
  },
  /** governor: only ever steps down */
  downgrade() {
    const next: Tier | null = tier === "high" ? "med" : tier === "med" ? "low" : null;
    if (next && mode === "auto") { tier = next; apply(); }
  },
  init: apply,
};
