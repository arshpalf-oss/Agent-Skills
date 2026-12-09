/**
 * Pantheon mock state. This file is the seam where the real backend will
 * plug in: every shape below maps 1:1 to a collection described in
 * ARCHITECTURE.md (artifacts, claims, sources, events, tasks, notes, cards).
 */

export type ToolId = "home" | "scout" | "quill" | "forge" | "kronos" | "study" | "atlas";

export type Tool = {
  id: ToolId;
  name: string;
  route: string;
  glyph: string;
  accent: string;
  tagline: string;
  role: string;
  skills: string[];
};

export const USER = {
  name: "Aarav Mehta",
  short: "Aarav",
  program: "BBA · Semester 3",
  institution: "Faculty of Management Studies",
  timezone: "Asia/Kolkata",
};

export const TODAY = new Date("2026-12-08T19:42:00+05:30");

export const TOOLS: Tool[] = [
  {
    id: "scout",
    name: "Scout",
    route: "/scout",
    glyph: "radar",
    accent: "#7fe3ff",
    tagline: "Answers with receipts",
    role: "Research · verification · debate",
    skills: ["deep-research", "audit-reference-originality", "audit-verify-explain-grade-5", "iterate-until-verified"],
  },
  {
    id: "quill",
    name: "Quill",
    route: "/quill",
    glyph: "pen",
    accent: "#ffb86b",
    tagline: "Every register, one desk",
    role: "Writing · rewriting · dictation",
    skills: ["copywriting-tone-of-voice-creator", "copywriting-prose-creator", "humanizer-en-asd-ste100", "press-release-writer"],
  },
  {
    id: "forge",
    name: "Forge",
    route: "/forge",
    glyph: "layers",
    accent: "#ff7a5c",
    tagline: "Spec in, artifact out",
    role: "Deck · doc · sheet · PDF · image",
    skills: ["training-report", "site-launch-checklist", "html-demo", "design-first-ui-prompting"],
  },
  {
    id: "kronos",
    name: "Kronos",
    route: "/kronos",
    glyph: "clock",
    accent: "#cfa96b",
    tagline: "Plan against actual",
    role: "Time · tasks · close-out · memory",
    skills: ["workflow-score-to-target", "workflow-progress-screenshots", "workflow-threads-manager", "weekly-project-roundup"],
  },
  {
    id: "study",
    name: "Study Desk",
    route: "/study",
    glyph: "book",
    accent: "#8ce99a",
    tagline: "Keywords become notes",
    role: "Lectures · notes · cards · exams",
    skills: ["deep-research", "html-explainer-video", "stitched-full-page-capture", "audit-verify-explain-grade-5"],
  },
  {
    id: "atlas",
    name: "Atlas",
    route: "/atlas",
    glyph: "grid",
    accent: "#d8b878",
    tagline: "Every technique in the repo",
    role: "Skill library · routing · provenance",
    skills: ["web-technique-to-skill", "article-prompts-to-skills", "skill-progressive-disclosure-design"],
  },
];

export const toolById = (id: ToolId) => TOOLS.find((t) => t.id === id)!;

/* ── home: today ─────────────────────────────────────────────── */

export type Slot = {
  time: string;
  title: string;
  tool: ToolId;
  state: "done" | "now" | "next" | "slipped";
  planned: number;
  actual: number;
};

export const PLAN: Slot[] = [
  { time: "07:30", title: "Revision · Business Statistics ch. 4", tool: "study", state: "done", planned: 45, actual: 38 },
  { time: "09:00", title: "Lecture · Marketing Management (LT-3)", tool: "study", state: "done", planned: 90, actual: 90 },
  { time: "11:15", title: "Quick-commerce market study — research pass", tool: "scout", state: "done", planned: 60, actual: 96 },
  { time: "14:00", title: "Assignment draft · structure + rubric map", tool: "quill", state: "done", planned: 45, actual: 29 },
  { time: "17:30", title: "Deck for Thursday's seminar", tool: "forge", state: "now", planned: 40, actual: 18 },
  { time: "20:00", title: "Flashcards · Financial Accounting", tool: "study", state: "next", planned: 30, actual: 0 },
  { time: "21:30", title: "Kronos close-out", tool: "kronos", state: "next", planned: 5, actual: 0 },
];

export const INBOX = [
  { kind: "keywords", title: "47 keywords · Marketing Management", meta: "captured 09:00–10:30 · unprocessed", tool: "study" as ToolId },
  { kind: "memo", title: "Voice memo · 1:24 after Statistics", meta: "transcribed · awaiting filing", tool: "study" as ToolId },
  { kind: "link", title: "5 sources pulled for quick-commerce study", meta: "Scout run 11:15 · 2 disputed claims", tool: "scout" as ToolId },
  { kind: "task", title: "Print assignment brief before Thursday", meta: "no date · suggested for Wed 18:00", tool: "kronos" as ToolId },
];

export type Artifact = {
  id: string;
  title: string;
  kind: string;
  tool: ToolId;
  status: "draft" | "verified" | "ready";
  meta: string;
  derivedFrom?: string;
};

export const ARTIFACTS: Artifact[] = [
  { id: "a1", title: "Quick-commerce in Tier-2 India", kind: "research.answer", tool: "scout", status: "verified", meta: "9 sources · 6 claims · 2 disputed" },
  { id: "a2", title: "Seminar deck · market entry", kind: "deck.spec", tool: "forge", status: "draft", meta: "11 slides · from a1" , derivedFrom: "a1" },
  { id: "a3", title: "Assignment draft · structure + rubric", kind: "assignment.outline", tool: "quill", status: "draft", meta: "1,240 words · APA" , derivedFrom: "a1" },
  { id: "a4", title: "Debate brief · dark stores are retail's future", kind: "debate.brief", tool: "scout", status: "verified", meta: "8 points · 4 rebuttals" },
  { id: "a5", title: "Lecture note · Marketing Management", kind: "note.lecture", tool: "study", status: "verified", meta: "anchored 22/24 · PDF ready" },
  { id: "a6", title: "Mock paper · Statistics unit 3–4", kind: "exam.sheet", tool: "study", status: "ready", meta: "18 questions · answer key" },
];

export const HERO_STATS = [
  { label: "Focus today", value: "4h 11m", sub: "of 5h 15m planned" },
  { label: "Plan fidelity", value: "78", unit: "%", sub: "7-day mean 71%" },
  { label: "Cards due", value: "38", sub: "12 overdue" },
  { label: "Next deadline", value: "T-4", sub: "Assignment · Dec 12" },
];

export const FOCUS_SPARK = [38, 52, 44, 71, 63, 80, 76, 91, 68, 88, 74, 96];

/* ── scout ──────────────────────────────────────────────────── */

export const SCOUT_QUESTION =
  "Is the dark-store model actually profitable in Indian Tier-2 cities, or is it growth bought with cash?";

export const SCOUT_STEPS = [
  { label: "Scoped the question · 3 sub-queries", t: "0.4s" },
  { label: "Searched: financials · unit economics · Tier-2 filings", t: "2.1s" },
  { label: "Fetched 14 pages · archived 11", t: "6.8s" },
  { label: "Extracted 23 candidate claims", t: "9.2s" },
  { label: "Cross-checked against 2nd source · 17 kept", t: "12.4s" },
  { label: "Entailment pass · 3 weakened, 1 rejected", t: "15.1s" },
  { label: "Synthesised · citations assembled from corpus", t: "17.6s" },
];

export type Claim = {
  id: string;
  text: string;
  verdict: "supported" | "disputed" | "unsupported" | "weak";
  confidence: number;
  sources: number[];
  emphasis?: string;
};

export const SCOUT_CLAIMS: Claim[] = [
  {
    id: "c1",
    text: "Dark-store economics improve sharply at higher order density; the break-even cited by two operators is around 1,100–1,300 orders per store per day, well above Tier-2 volumes today.",
    verdict: "supported",
    confidence: 0.86,
    sources: [1, 3],
    emphasis: "1,100–1,300 orders per store per day",
  },
  {
    id: "c2",
    text: "Contribution margin per order in Tier-2 is roughly ₹18–24 before delivery cost, and delivery cost alone runs ₹26–34 at current basket sizes.",
    verdict: "supported",
    confidence: 0.79,
    sources: [2, 5],
    emphasis: "₹26–34 at current basket sizes",
  },
  {
    id: "c3",
    text: "One analyst note argues Tier-2 can reach profitability two quarters earlier than Tier-1 did because rent and rider costs are 30–40% lower.",
    verdict: "disputed",
    confidence: 0.44,
    sources: [4],
    emphasis: "30–40% lower",
  },
  {
    id: "c4",
    text: "Company filings for the two listed players do not break out Tier-2 unit economics separately, so any city-level claim is an estimate rather than a disclosure.",
    verdict: "supported",
    confidence: 0.91,
    sources: [1, 6],
    emphasis: "do not break out Tier-2 unit economics",
  },
  {
    id: "c5",
    text: "Growth in Tier-2 order volume outpaced Tier-1 for four consecutive quarters, per the industry association's dashboard.",
    verdict: "weak",
    confidence: 0.38,
    sources: [7],
    emphasis: "four consecutive quarters",
  },
];

export const SCOUT_SOURCES = [
  { id: 1, dom: "bseindia.com", title: "Q2 FY26 investor presentation — operational metrics", quote: "Store-level payback is disclosed at the company level; city-tier splits are not reported.", fetched: "08 Dec 11:21", score: 0.94 },
  { id: 2, dom: "the-ken.com", title: "The unit economics of 10-minute delivery", quote: "Delivery cost per order remains above contribution in smaller baskets.", fetched: "08 Dec 11:22", score: 0.9 },
  { id: 3, dom: "business-standard.com", title: "Dark stores chase density, not footprint", quote: "Operators describe 1,100–1,300 orders per store per day as the density threshold.", fetched: "08 Dec 11:24", score: 0.88 },
  { id: 4, dom: "analyst-note.pdf", title: "Tier-2 acceleration thesis (broker note)", quote: "Lower rent and rider cost could pull forward breakeven by two quarters.", fetched: "08 Dec 11:25", score: 0.61 },
  { id: 5, dom: "economic-times.com", title: "Quick commerce's basket problem", quote: "Average order value in Tier-2 sits 18% below metro baskets.", fetched: "08 Dec 11:27", score: 0.85 },
  { id: 6, dom: "sebi.gov.in", title: "Disclosure norms for segment reporting", quote: "Segment reporting is required by business, not by geography.", fetched: "08 Dec 11:29", score: 0.92 },
  { id: 7, dom: "rai-association.org", title: "Retail dashboard Q3", quote: "Tier-2 order growth led Tier-1 across the reported period.", fetched: "08 Dec 11:31", score: 0.55 },
];

export const DEBATE = {
  motion: "Dark stores are the future of Indian retail, not a subsidy in disguise.",
  forPoints: [
    { p: "Density economics flip positive once a store crosses ~1,200 orders/day.", src: 3 },
    { p: "Tier-2 rent and rider costs are structurally lower than metro.", src: 4 },
    { p: "Consumers pay for time; the willingness-to-pay floor is above the marginal cost of the last kilometre.", src: 2 },
    { p: "Capex per dark store is a fraction of a comparable high-street format.", src: 1 },
  ],
  againstPoints: [
    { p: "Contribution per order (₹18–24) sits below delivery cost (₹26–34).", src: 2 },
    { p: "Tier-2 basket value is 18% lower, so density must be higher to break even.", src: 5 },
    { p: "No listed player discloses Tier-2 unit economics — the claim is unproven, not proven.", src: 1 },
    { p: "Growth has been financed by discounting; removing it compresses volume, per two operators.", src: 5 },
  ],
  rebuttals: [
    { p: "To \"lower rent\": rent is a small share of cost; rider utilisation is the binding constraint.", src: 2 },
    { p: "To \"density threshold\": Tier-2 catchments may never reach 1,200 orders/day per store.", src: 3 },
  ],
};

/* ── quill ──────────────────────────────────────────────────── */

export const STYLE_PACKS = [
  { id: "corporate", name: "Corporate memo", meta: "neutral · short clauses · no hedging", grade: "10.2", words: 46 },
  { id: "academic", name: "Academic APA", meta: "formal · third person · cited", grade: "13.8", words: 58 },
  { id: "debate", name: "Debate brief", meta: "assertive · claim-first · sourced", grade: "11.4", words: 34 },
  { id: "letter", name: "Formal letter", meta: "salutation · 3 paragraphs · close", grade: "9.6", words: 41 },
  { id: "notes", name: "Study notes", meta: "keyword-dense · bullets · anchors", grade: "8.4", words: 22 },
  { id: "plain", name: "Plain English pass", meta: "de-slop · active voice · 15 words", grade: "7.9", words: 18 },
];

export const QUILL_DOC = `To: Dr. Nandini Rao, Course Coordinator
Subject: Extension request — Market Study (BBA-3, Marketing Management)

Respected Ma'am,

I am writing to request a four-day extension for the quick-commerce market study, currently due 12 December. Two of the primary sources cited in the brief — the Q2 investor presentation and the industry dashboard — were revised on 6 December, which changed the Tier-2 unit-economics section I had already drafted.

I have attached the revised structure and the source list, along with the two revised figures. The remaining work is the regression on basket size, which I can complete by 16 December.

I would be grateful for your consideration and am happy to submit the completed sections for review earlier if that helps.

Yours sincerely,
Aarav Mehta
BBA · Semester 3`;

export const QUILL_METRICS = [
  { k: "Grade level", v: "9.6", d: "target 9–11" },
  { k: "Passive voice", v: "8%", d: "4 of 48 clauses" },
  { k: "Sentence mean", v: "17.2", d: "words" },
  { k: "Locked facts", v: "5", d: "from Scout a1" },
];

/* ── forge ──────────────────────────────────────────────────── */

export const FORGE_SOURCE = { id: "a4", title: "Debate brief · dark stores", tool: "scout" as ToolId };

export const FORGE_SPEC: [string, string | string[]][] = [
  ["artifact", "deck.spec"],
  ["from", "debate.brief#a4"],
  ["renderer", "pptxgenjs@3.12"],
  ["theme", "ledger-dark"],
  ["slides", "11"],
  ["constraints", ["one claim per slide", "every bullet carries a source id", "no bullet over 14 words"]],
];

export const FORGE_SLIDES = [
  { t: "Dark stores are the future of Indian retail", l: "Motion · BBA-3 seminar · 11 Dec", bar: true },
  { t: "The claim, in one line", l: "Density, not discounting, decides whether the model pays." },
  { t: "What the filings actually say", l: "No listed player discloses Tier-2 unit economics." },
  { t: "Unit economics at a glance", l: "Contribution ₹18–24 · delivery ₹26–34" },
  { t: "The density threshold", l: "1,100–1,300 orders per store per day" },
  { t: "Where the thesis could break", l: "Basket value 18% lower in Tier-2" },
  { t: "Steel-man the other side", l: "Lower rent and rider cost pull breakeven forward" },
  { t: "Rebuttal 1 · rent is not the constraint", l: "Rider utilisation binds before rent does" },
  { t: "Rebuttal 2 · catchments may never fill", l: "Tier-2 density ceiling is the open question" },
  { t: "What would change my mind", l: "Store-level disclosure, two quarters of data" },
  { t: "Sources", l: "7 archived pages · app.bseindia · the-ken · BS" },
];

/* ── kronos ─────────────────────────────────────────────────── */

export const KRONOS_EVENTS = [
  { time: "07:34", title: "Revision · Business Statistics", kind: "study", actual: 38, planned: 45, state: "done" },
  { time: "09:02", title: "Lecture · Marketing Management", kind: "lecture", actual: 90, planned: 90, state: "done" },
  { time: "11:18", title: "Scout run · quick-commerce research", kind: "artifact", actual: 96, planned: 60, state: "done" },
  { time: "13:05", title: "Lunch + walk", kind: "rest", actual: 55, planned: 45, state: "done" },
  { time: "14:04", title: "Quill · assignment structure", kind: "artifact", actual: 29, planned: 45, state: "done" },
  { time: "16:10", title: "Gap · phone, no task logged", kind: "gap", actual: 62, planned: 0, state: "gap" },
  { time: "17:32", title: "Forge · seminar deck", kind: "artifact", actual: 18, planned: 40, state: "now" },
  { time: "20:00", title: "Flashcards · Financial Accounting", kind: "study", actual: 0, planned: 30, state: "next" },
  { time: "21:30", title: "Close-out · 3 questions", kind: "review", actual: 0, planned: 5, state: "next" },
];

export const KRONOS_TASKS = [
  { id: "t1", title: "Finish deck for Thursday seminar", done: false, due: "Wed 18:00", slipped: 1, est: "40m" },
  { id: "t2", title: "Assignment · regression on basket size", done: false, due: "Dec 12", slipped: 0, est: "2h" },
  { id: "t3", title: "Statistics problem set 6", done: false, due: "Dec 10", slipped: 2, est: "1h 20m" },
  { id: "t4", title: "Read Business Law ch. 7", done: true, due: "Dec 07", slipped: 0, est: "50m" },
  { id: "t5", title: "Book library slot for group study", done: true, due: "Dec 07", slipped: 0, est: "10m" },
];

export const KRONOS_PATTERNS = [
  { v: "+34%", t: "Completion is higher on days you plan before 10:00." },
  { v: "2.4×", t: "Tasks estimated under 45 minutes finish more often than long ones." },
  { v: "Wed", t: "Wednesday evenings slip most — 3 of the last 4." },
  { v: "62m", t: "Average unlogged gap today, 41m this week." },
];

export const WEEK_BARS = [
  { id: "mon", d: "M", plan: 78, actual: 64 },
  { id: "tue", d: "T", plan: 70, actual: 71 },
  { id: "wed", d: "W", plan: 82, actual: 48 },
  { id: "thu", d: "T", plan: 74, actual: 79 },
  { id: "fri", d: "F", plan: 66, actual: 58 },
  { id: "sat", d: "S", plan: 40, actual: 35 },
  { id: "sun", d: "S", plan: 30, actual: 12 },
];

/* ── study desk ─────────────────────────────────────────────── */

export const COURSES = [
  { code: "BBA-301", name: "Marketing Management", color: "#8ce99a", grounding: 0.72, lectures: 14, cards: 96 },
  { code: "BBA-302", name: "Business Statistics", color: "#7fe3ff", grounding: 0.86, lectures: 12, cards: 141 },
  { code: "BBA-303", name: "Financial Accounting", color: "#ffb86b", grounding: 0.54, lectures: 11, cards: 63 },
  { code: "BBA-304", name: "Business Law", color: "#b79cff", grounding: 0.31, lectures: 9, cards: 24 },
];

export const LECTURE = {
  course: "BBA-301",
  title: "Marketing Management · Lecture 14",
  topic: "Distribution strategy and the quick-commerce channel",
  date: "08 Dec 2026 · 09:00–10:30",
  room: "LT-3",
  keywords: [
    { text: "channel conflict", t: "09:04" },
    { text: "dark store", t: "09:11" },
    { text: "intensive distribution", t: "09:18" },
    { text: "AIDA", t: "09:26" },
    { text: "last mile cost", t: "09:33" },
    { text: "basket size", t: "09:41" },
    { text: "selective distribution", t: "09:48" },
    { text: "channel margin stack", t: "09:55" },
    { text: "cannibalisation", t: "10:02" },
    { text: "pull vs push", t: "10:09" },
    { text: "category captaincy", t: "10:17" },
    { text: "fill rate", t: "10:23" },
  ],
};

export type NoteLine = { anchor: string; kind: "src" | "inf" | "page"; text: string; bold?: string };

export const NOTE_LINES: NoteLine[] = [
  { anchor: "S1", kind: "src", text: "Distribution is a set of decisions about who sells, where stock sits, and who absorbs the risk of unsold inventory.", bold: "who absorbs the risk" },
  { anchor: "S1", kind: "src", text: "Intensive distribution maximises availability; selective protects margin and brand. Quick commerce pushes categories toward intensive.", bold: "intensive" },
  { anchor: "P3", kind: "page", text: "Channel margin stack: brand → distributor → dark store → rider → consumer. Each transfers cost, not value.", bold: "transfers cost, not value" },
  { anchor: "S2", kind: "src", text: "A dark store is a fulfilment node, not a shop: no walk-in revenue, so every rupee of rent must be paid by delivery orders.", bold: "fulfilment node, not a shop" },
  { anchor: "INF", kind: "inf", text: "Inference: if basket value falls, the fixed rent per order rises — which is why Tier-2 needs higher density, not lower prices.", bold: "higher density, not lower prices" },
  { anchor: "S2", kind: "src", text: "Channel conflict appears when the same brand sells through kirana and quick commerce at different effective prices.", bold: "Channel conflict" },
  { anchor: "S3", kind: "src", text: "Cannibalisation is measurable: compare metro kirana volume before and after a dark store opens within 2 km.", bold: "within 2 km" },
  { anchor: "INF", kind: "inf", text: "Inference: category captaincy is the lecturer's likely exam link to the previous unit on trade marketing.", bold: "likely exam link" },
];

export const GROUNDING = {
  syllabus: true,
  readings: { have: 2, total: 9 },
  slides: 4,
  recallMemo: true,
  photos: 3,
  transcript: false,
};

export const CARDS = [
  { front: "Intensive vs selective distribution — the trade-off in one line.", back: "Availability vs margin control; intensive suits low-consideration FMCG, selective suits premium and durables." },
  { front: "Why does a dark store need higher density than a kirana?", back: "No walk-in revenue, so rent is recovered only through delivery orders; fixed cost per order falls as order count rises." },
  { front: "Channel margin stack, in order.", back: "Brand → distributor → dark store → rider → consumer. Each layer transfers cost rather than creating value." },
];

export const EXAM_SHEET = {
  course: "BBA-302 · Business Statistics",
  scope: "Unit 3–4 · probability distributions · hypothesis testing",
  questions: 18,
  marks: 70,
  generated: "from 12 lecture notes · 141 cards",
  types: [
    { t: "MCQ", n: 8 },
    { t: "Short answer", n: 6 },
    { t: "Numerical", n: 3 },
    { t: "Case", n: 1 },
  ],
};

export const SKILL_USAGE: Record<string, ToolId[]> = {
  "deep-research": ["scout", "study"],
  "audit-verify-explain-grade-5": ["scout", "study"],
  "audit-reference-originality": ["scout"],
  "iterate-until-verified": ["scout"],
  "audit-ai-design-slop": ["home"],
  "design-first-ui-prompting": ["forge", "home"],
  "copywriting-tone-of-voice-creator": ["quill"],
  "copywriting-prose-creator": ["quill"],
  "humanizer-en-asd-ste100": ["quill"],
  "press-release-writer": ["quill"],
  "training-report": ["forge"],
  "site-launch-checklist": ["forge"],
  "html-demo": ["forge"],
  "weekly-project-roundup": ["kronos"],
  "workflow-score-to-target": ["kronos"],
  "workflow-progress-screenshots": ["kronos"],
  "workflow-threads-manager": ["kronos"],
  "dark-glass-clean-layout": ["home", "atlas"],
  "neoclassical-ledger-ui": ["home", "forge"],
  "technical-wireframe-info-layout": ["home", "scout"],
  "moss-glass-controls": ["home", "atlas"],
  "dither-background": ["home"],
  "ambient-section-particles": ["home", "study"],
  "number-details": ["home", "kronos"],
  "thinking-orbs": ["scout", "study"],
  "scroll-progress-timeline": ["kronos"],
  "html-explainer-video": ["study"],
  "stitched-full-page-capture": ["study"],
  "web-technique-to-skill": ["atlas"],
  "article-prompts-to-skills": ["atlas"],
  "skill-progressive-disclosure-design": ["atlas"],
  "shade-glass-button-press": ["quill", "scout"],
  "shaders-cursor-ripples": ["home"],
  "motion-director": ["home"],
  "web-motion-auditor": ["home"],
};
