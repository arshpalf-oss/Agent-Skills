/**
 * Motion tokens — one small set, reused everywhere.
 * Durations, easings and offsets come from the `animation-systems` skill:
 * micro 120–200, state 180–260, popover 220–320, section 400–800, hero 800–1600.
 */

export const DUR = {
  micro: 0.14,
  state: 0.22,
  pop: 0.28,
  section: 0.62,
  hero: 1.1,
} as const;

export const EASE = {
  out: [0.22, 1, 0.36, 1] as const,
  inOut: [0.65, 0, 0.35, 1] as const,
  in: [0.55, 0, 0.75, 0.2] as const,
  /** for GSAP string easings */
  gsapOut: "power3.out",
  gsapInOut: "power2.inOut",
  gsapExpo: "expo.out",
} as const;

export const OFFSET = { sm: 8, md: 16, lg: 24 } as const;
export const STAGGER = { tight: 0.032, base: 0.055, loose: 0.09 } as const;

export const prefersReduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const finePointer = () =>
  typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
