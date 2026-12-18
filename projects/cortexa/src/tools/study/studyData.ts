import { SUBJECTS } from "../kronos/data";

export { SUBJECTS };
export type Pri = 0 | 1 | 2 | 3; // 0 = supporting detail, 1 = must-know, 2 = important, 3 = good to know
export type Origin = "keyword" | "audio" | "slides" | "web" | "ai";
export type Line = { id: string; text: string; pri: Pri; origin: Origin; src?: string; ts?: number };
export type Section = { id: string; heading: string; lines: Line[] };
export type Keyword = { id: string; t: number; text: string; pri: Pri };
export type Lecture = {
  id: string; subject: string; title: string; date: string;
  keywords: Keyword[]; slides: string[]; secs: number;
  status: "draft" | "built"; sections: Section[]; sample?: boolean; ai?: string;
};
export type Sent = { id: string; title: string; date: string; time: string; kind: "exam" | "lecture" | "assignment"; subject: string; at: string };

export const uid = () => Math.random().toString(36).slice(2, 9);

/** The three levels: name, marker, one-line meaning. Colour comes from CSS (.p1 .p2 .p3); the marker and weight keep it readable in print. */
export const LEVELS: Record<1 | 2 | 3, { name: string; mark: string; hint: string }> = {
  1: { name: "Must-know", mark: "★", hint: "Read this even if you read nothing else" },
  2: { name: "Important", mark: "●", hint: "Second pass of revision" },
  3: { name: "Good to know", mark: "○", hint: "Context and examples" },
};
export const ORIGIN_LABEL: Record<Origin, string> = { keyword: "Your keyword", audio: "Lecture audio", slides: "Slides", web: "Web", ai: "AI from transcript" };

export const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const pad = (n: number) => String(n).padStart(2, "0");
export const isoOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (iso: string, n: number) => { const [y, m, d] = iso.split("-").map(Number); return isoOf(new Date(y, m - 1, d + n)); };

const L = (text: string, pri: Pri, origin: Origin, extra: Partial<Line> = {}): Line => ({ id: uid(), text, pri, origin, ...extra });

/** A worked sample so the screens have something to show. Written by hand: nothing here came from a real lecture. */
export function sampleLecture(date: string): Lecture {
  return {
    id: "sample-cf", subject: "Corporate Finance", title: "Capital structure (sample)", date, keywords: [], slides: ["capital-structure.pdf (sample)"], secs: 3120, status: "built", sample: true,
    sections: [
      { id: "s1", heading: "Why capital structure matters", lines: [
        L("Capital structure: the mix of debt and equity a firm uses to fund its assets.", 1, "slides", { ts: 95 }),
        L("Goal: pick the mix that minimises the cost of capital and so maximises firm value.", 1, "audio", { ts: 140 }),
        L("Debt is cheaper than equity because lenders are paid first and interest is tax-deductible.", 2, "audio", { ts: 210 }),
        L("Seedha rule: zyada debt, zyada risk. Cheaper funding is not free funding.", 3, "keyword", { ts: 260 }),
      ] },
      { id: "s2", heading: "Modigliani–Miller", lines: [
        L("MM Proposition I (no taxes): firm value does not depend on the debt–equity mix.", 1, "slides", { ts: 640 }),
        L("MM Proposition II (no taxes): cost of equity rises linearly with the debt-to-equity ratio, offsetting cheaper debt.", 1, "audio", { ts: 720 }),
        L("With corporate tax, debt adds value through the interest tax shield.", 2, "audio", { ts: 810 }),
        L("MM assumes perfect markets: no taxes, no bankruptcy costs, no information gaps.", 2, "keyword", { ts: 870 }),
      ] },
      { id: "s3", heading: "Trade-off and pecking order", lines: [
        L("Trade-off theory: the best mix balances the tax shield against the expected cost of financial distress.", 1, "slides", { ts: 1500 }),
        L("Pecking order theory: firms prefer internal funds, then debt, then new equity.", 1, "audio", { ts: 1620 }),
        L("Reason for the order: information asymmetry. Issuing equity can signal that shares are overvalued.", 2, "audio", { ts: 1700 }),
        L("Optimal structure differs by industry: stable cash flows carry more debt.", 3, "web", { ts: 1800, src: "example.org/capital-structure (sample, not a real source)" }),
      ] },
      { id: "s4", heading: "Cost of capital", lines: [
        L("WACC = E/V × Re + D/V × Rd × (1 − Tc).", 1, "slides", { ts: 2400 }),
        L("Use market values, not book values, for the weights.", 2, "audio", { ts: 2480 }),
        L("Lecturer repeated: Re is usually estimated with CAPM. Check the formula in the next class.", 3, "keyword", { ts: 2580 }),
      ] },
    ],
  };
}

/** Sample build: a real build would transcribe the audio and read the slides. Here, keywords are grouped by time and marked from what you typed. */
export function buildSections(l: Lecture, prefs: Record<string, Pri>): Section[] {
  const kws = l.keywords.slice().sort((a, b) => a.t - b.t);
  const parts = Math.min(3, Math.max(1, Math.ceil(kws.length / 4)));
  const size = Math.ceil(kws.length / parts);
  const out: Section[] = [];
  for (let i = 0; i < parts; i++) {
    const chunk = kws.slice(i * size, (i + 1) * size);
    if (!chunk.length) continue;
    out.push({
      id: uid(), heading: parts === 1 ? "Lecture keywords" : `Part ${i + 1} · ${clock(chunk[0].t)}–${clock(chunk[chunk.length - 1].t)}`,
      lines: chunk.map((k) => L(k.text, prefs[k.text.toLowerCase()] ?? (k.pri || 2), "keyword", { ts: k.t })),
    });
  }
  if (l.slides.length) out.push({ id: uid(), heading: "From the slides", lines: l.slides.map((s) => L(`Slides attached: ${s}. Sample build: the slide text was not read.`, 3, "slides")) });
  return out;
}

/** Practice Q&A from the notes themselves. A line written "Term: explanation" becomes a question; a bare keyword is flagged. */
export function practice(l: Lecture): { q: string; a: string; thin: boolean; pri: Pri }[] {
  return l.sections.flatMap((s) => s.lines).filter((x) => x.pri === 1 || x.pri === 2).map((x) => {
    const m = x.text.match(/^([^:.–—]{3,60}?)(?:\s*[:–—]\s*|\s+\()(.+)$/);
    if (m && m[2].length > 18) return { q: `Explain: ${m[1].trim()}`, a: m[2].replace(/\)$/, "").trim(), thin: false, pri: x.pri };
    if (x.text.split(" ").length > 6) return { q: `State and explain: “${x.text.split(" ").slice(0, 7).join(" ")}…”`, a: x.text, thin: false, pri: x.pri };
    return { q: `Explain “${x.text}” in your own words.`, a: "Only the keyword was captured. Add detail to this line in Notes to get a model answer.", thin: true, pri: x.pri };
  });
}

/** Likely questions: a guess from emphasis (level, and how many sources mention it). Not from your lecturer or a paper. */
export function likely(l: Lecture) {
  return l.sections.flatMap((s) => s.lines.map((x) => ({ x, h: s.heading }))).filter(({ x }) => x.pri === 1 || x.pri === 2)
    .map(({ x, h }) => ({ x, h, score: (x.pri === 1 ? 3 : 1.5) + (x.origin === "slides" ? 1 : 0) + (x.origin === "keyword" ? 1 : 0) }))
    .sort((a, b) => b.score - a.score).slice(0, 5)
    .map(({ x, h, score }, i) => ({ id: x.id, kind: i % 2 ? "Case-style" : "Short answer", text: i % 2 ? `A firm is deciding on “${h.toLowerCase()}”. Apply the idea: ${x.text.slice(0, 90)}` : `Explain with an example: ${x.text.slice(0, 100)}`, score }));
}

export type Session = { id: string; date: string; time: string; title: string; kind: "lecture" | "exam" };
/** A revision schedule ending the day before the exam: one session per section, then a level-1 pass. */
export function schedule(l: Lecture, exam: string, today: string): Session[] {
  const secs = l.sections;
  const span = Math.max(1, Math.min(secs.length, Math.floor((new Date(exam).getTime() - new Date(today).getTime()) / 864e5) - 1));
  const out: Session[] = [];
  for (let i = 0; i < span; i++) out.push({ id: uid(), date: addDays(today, 1 + Math.floor((i * Math.max(1, Math.floor((new Date(exam).getTime() - new Date(today).getTime()) / 864e5) - 2)) / span)), time: "18:00", title: `Revise ${l.subject}: ${secs[i % secs.length]?.heading ?? l.title}`, kind: "lecture" });
  out.push({ id: uid(), date: addDays(exam, -1), time: "19:00", title: `Final pass: ${l.subject} level 1 and 2 notes`, kind: "lecture" });
  out.push({ id: uid(), date: exam, time: "10:00", title: `${l.subject} exam`, kind: "exam" });
  return out;
}
