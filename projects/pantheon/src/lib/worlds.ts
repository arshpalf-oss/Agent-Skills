import type { World } from "../audio/SoundEngine";

export type WorldMeta = {
  id: World;
  route: string;
  name: string;
  kicker: string;
  sigil: string;
  /** portal wipe colour + ink + display font/weight */
  portalBg: string;
  portalInk: string;
  portalFont: string;
  portalWeight: number;
  /** the world's own one-line identity */
  vibe: string;
  skills: string[];
};

export const WORLDS: WorldMeta[] = [
  {
    id: "home",
    route: "/",
    name: "Observatory",
    kicker: "the hub",
    sigil: "◉",
    portalBg: "#07070a",
    portalInk: "#d8b878",
    portalFont: "var(--serif)",
    portalWeight: 500,
    vibe: "Six rooms, one spine. The only place that shows you all of them.",
    skills: ["dark-glass-clean-layout", "technical-wireframe-info-layout", "neoclassical-ledger-ui", "ambient-section-particles"],
  },
  {
    id: "scout",
    route: "/scout",
    name: "Scout",
    kicker: "the signal room",
    sigil: "◈",
    portalBg: "#04070a",
    portalInk: "#c9f6ff",
    portalFont: "var(--mono)",
    portalWeight: 400,
    vibe: "A measurement instrument. Claims are nodes, sources are probes.",
    skills: ["technical-wireframe-info-layout", "dither-background", "deep-research", "audit-verify-explain-grade-5"],
  },
  {
    id: "quill",
    route: "/quill",
    name: "Quill",
    kicker: "the paper room",
    sigil: "❦",
    portalBg: "#efe2c8",
    portalInk: "#2c241b",
    portalFont: "var(--serif)",
    portalWeight: 500,
    vibe: "Daylight, ink and ledger rules. Registers are objects, not settings.",
    skills: ["neoclassical-ledger-ui", "copywriting-tone-of-voice-creator", "copywriting-prose-creator", "humanizer-en-asd-ste100"],
  },
  {
    id: "forge",
    route: "/forge",
    name: "Forge",
    kicker: "the foundry",
    sigil: "▚",
    portalBg: "#0a0a0a",
    portalInk: "#ff5b21",
    portalFont: "'Bebas Neue', var(--sans)",
    portalWeight: 400,
    vibe: "A workshop. Spec goes in, a physical plate comes out the other side.",
    skills: ["documentary-brutalist-agency", "training-report", "html-demo", "design-first-ui-prompting"],
  },
  {
    id: "kronos",
    route: "/kronos",
    name: "Kronos",
    kicker: "the chronograph",
    sigil: "◔",
    portalBg: "#0a0714",
    portalInk: "#c9b6ff",
    portalFont: "var(--sans)",
    portalWeight: 200,
    vibe: "Night instrument. The day is a dial; plan and actual are two hands.",
    skills: ["glass-dark-mode-clock", "scroll-progress-timeline", "workflow-score-to-target", "number-details"],
  },
  {
    id: "study",
    route: "/study",
    name: "Study Desk",
    kicker: "the field guide",
    sigil: "✳",
    portalBg: "#eef1e4",
    portalInk: "#22301f",
    portalFont: "'Archivo Variable', var(--sans)",
    portalWeight: 300,
    vibe: "A naturalist's notebook. Lectures are specimens, pinned and labelled.",
    skills: ["sylva-field-guide-layout", "paint-ink-on-scroll", "deep-research", "html-explainer-video"],
  },
  {
    id: "atlas",
    route: "/atlas",
    name: "Atlas",
    kicker: "the index",
    sigil: "☰",
    portalBg: "#0d0b09",
    portalInk: "#e8dcc2",
    portalFont: "var(--serif)",
    portalWeight: 500,
    vibe: "A card catalogue. Every technique in the repo, filed and tabbed.",
    skills: ["book-serif-index", "web-technique-to-skill", "article-prompts-to-skills", "skill-progressive-disclosure-design"],
  },
];

export const worldForPath = (path: string): World => {
  const hit = WORLDS.find((w) => w.route === path);
  return (hit?.id ?? "home") as World;
};

export const metaFor = (id: World) => WORLDS.find((w) => w.id === id)!;
