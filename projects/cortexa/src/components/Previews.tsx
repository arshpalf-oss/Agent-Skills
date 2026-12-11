import { useEffect, useRef, useState } from "react";

/** Small live mock of each tool. Sample content only; nothing here is connected to anything. */

export function ScoutPreview() {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = cv.current!, g = c.getContext("2d")!;
    const S = 220; c.width = S * 2; c.height = S * 2; g.scale(2, 2);
    const blips = Array.from({ length: 8 }, (_, i) => ({ a: i * 2.1, r: 30 + ((i * 37) % 70) }));
    let raf = 0;
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      g.clearRect(0, 0, S, S);
      g.strokeStyle = "rgba(255,255,255,.2)";
      for (let r = 25; r <= 100; r += 25) { g.beginPath(); g.arc(110, 110, r, 0, 7); g.stroke(); }
      g.beginPath(); g.moveTo(10, 110); g.lineTo(210, 110); g.moveTo(110, 10); g.lineTo(110, 210); g.stroke();
      const sw = (t / 1000) * 1.6;
      for (let i = 0; i < 40; i++) {
        g.strokeStyle = `rgba(255,255,255,${0.35 * (1 - i / 40)})`;
        g.beginPath(); g.moveTo(110, 110); g.lineTo(110 + Math.cos(sw - i * 0.03) * 100, 110 + Math.sin(sw - i * 0.03) * 100); g.stroke();
      }
      blips.forEach((b) => {
        const d = ((sw - b.a) % 6.283 + 6.283) % 6.283;
        g.fillStyle = `rgba(255,255,255,${Math.max(0.12, 1 - d / 3)})`;
        g.beginPath(); g.arc(110 + Math.cos(b.a) * b.r, 110 + Math.sin(b.a) * b.r, 3, 0, 7); g.fill();
      });
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  const src = ["reuters.com", "who.int", "worldbank.org", "nature.com"];
  return (
    <div className="pv pv-scout">
      <canvas ref={cv} style={{ width: 220, height: 220 }} aria-hidden="true" />
      <ul className="chips mono">{src.map((s, i) => <li key={s} style={{ animationDelay: `${i * 0.4}s` }}>[{i + 1}] {s}</li>)}</ul>
    </div>
  );
}

const PAIRS = [
  ["pls send me the report asap", "Kindly share the report at your earliest convenience."],
  ["we cant do this friday sorry", "Unfortunately, Friday does not work for us. Apologies."],
  ["need leave tmrw not well", "I would like to request leave tomorrow due to ill health."],
];
export function QuillPreview() {
  const [i, setI] = useState(0);
  const [txt, setTxt] = useState("");
  useEffect(() => {
    let alive = true, k = 0, phase = 0;
    const id = setInterval(() => {
      if (!alive) return;
      const [a, b] = PAIRS[i];
      if (phase === 0) { k++; setTxt(a.slice(0, k)); if (k >= a.length) { phase = 1; k = 0; } }
      else if (phase === 1) { k++; if (k > 14) { phase = 2; k = 0; } }
      else if (phase === 2) { k++; setTxt(b.slice(0, k)); if (k >= b.length) { phase = 3; k = 0; } }
      else { k++; if (k > 30) { clearInterval(id); setI((x) => (x + 1) % PAIRS.length); setTxt(""); } }
    }, 45);
    return () => { alive = false; clearInterval(id); };
  }, [i]);
  const formal = PAIRS[i][1].startsWith(txt) && txt.length > 0 && txt.length > PAIRS[i][0].length - 3 && txt !== PAIRS[i][0].slice(0, txt.length);
  return (
    <div className="pv pv-quill">
      <span className="mono dim">{formal ? "FORMAL" : "DRAFT"}</span>
      <p className={formal ? "serif" : ""}>{txt}<i className="caret" /></p>
    </div>
  );
}

export function ForgePreview() {
  return (
    <div className="pv pv-forge" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => <div key={i} className="slide" style={{ ["--i" as string]: i }}>
        <span className="mono">{["PPT", "XLSX", "DOCX", "PDF"][i]}</span>
        <div className="bars">{[40, 70, 55, 90].map((h, k) => <b key={k} style={{ height: `${h}%`, animationDelay: `${k * 0.12 + i * 0.2}s` }} />)}</div>
      </div>)}
    </div>
  );
}

export function KronosPreview() {
  const [d, setD] = useState(12);
  useEffect(() => { const id = setInterval(() => setD((x) => (x % 28) + 1), 900); return () => clearInterval(id); }, []);
  const tasks = ["Case study draft", "Marketing quiz", "Revision: Finance"];
  return (
    <div className="pv pv-kronos">
      <div className="cal">{Array.from({ length: 28 }, (_, i) => <span key={i} className={i + 1 === d ? "on" : (i % 6 === 2 ? "dot" : "")}>{i + 1}</span>)}</div>
      <ul className="mono">{tasks.map((t, i) => <li key={t} style={{ opacity: i === d % 3 ? 1 : 0.4 }}>{i === d % 3 ? "▸" : "·"} {t}</li>)}</ul>
    </div>
  );
}

export function StudyPreview() {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = cv.current!, g = c.getContext("2d")!;
    c.width = 480; c.height = 120; g.scale(2, 2);
    let raf = 0;
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      g.clearRect(0, 0, 240, 60);
      for (let i = 0; i < 80; i++) {
        const h = 4 + Math.abs(Math.sin(i * 0.3 + t / 400) * Math.sin(i * 0.11 + t / 900)) * 24;
        g.fillStyle = `rgba(255,255,255,${i < (t / 80) % 80 ? 0.9 : 0.3})`;
        g.fillRect(i * 3, 30 - h / 2, 2, h);
      }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  const kw = [["★", "NPV formula", "00:04:12"], ["●", "Porter's five forces", "00:11:40"], ["○", "Example: Tata", "00:19:05"]];
  return (
    <div className="pv pv-study">
      <canvas ref={cv} style={{ width: 240, height: 60 }} aria-hidden="true" />
      <ul className="mono">{kw.map(([p, k, t], i) => <li key={k} style={{ animationDelay: `${i * 0.7}s` }}><b>{p}</b> {k}<span className="dim">{t}</span></li>)}</ul>
    </div>
  );
}

export const PREVIEWS = [ScoutPreview, QuillPreview, ForgePreview, KronosPreview, StudyPreview];
