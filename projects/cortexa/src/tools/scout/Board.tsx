import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import type { Block, Result, Source } from "./data";

type Pos = { x: number; y: number };
type Link = { key: string; from: string; to: number; kind: Source["stance"] | "plain" };

function Dial({ value, sample = true }: { value: number; sample?: boolean }) {
  const len = 94.2; if (value < 0) return <span className="sc-mini">Not rated</span>;
  return (
    <svg className="sc-dial" viewBox="0 0 80 48" aria-label={`Credibility ${value} of 100${sample ? " (sample)" : ""}`}>
      <path d="M8 44 A32 32 0 0 1 72 44" className="sc-dial-bg" pathLength={100} />
      <path d="M8 44 A32 32 0 0 1 72 44" className="sc-dial-fg" pathLength={100} style={{ strokeDasharray: `${value} 100`, ["--len" as string]: len }} />
      <text x="40" y="42" textAnchor="middle">{value}</text>
    </svg>
  );
}

function stanceLabel(s?: Source["stance"]) {
  return s === "supports" ? "Supports" : s === "contradicts" ? "Contradicts" : s === "context" ? "Context" : "";
}

type BoardProps = {
  result: Result;
  runId: number;
  list: boolean;
  tidy: number;
  onHandoff: (id: "quill" | "forge" | "kronos") => void;
};

/** The evidence board: draggable cards, red strings that follow them, tilt and flip, pins, verdict stamp. */
export function Board({ result, runId, list, tidy, onHandoff }: BoardProps) {
  const board = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const pos = useRef<Record<string, Pos>>({});
  const raf = useRef(0);
  const [pinned, setPinned] = useState<Record<number, boolean>>({});
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});
  const [hot, setHot] = useState<number | null>(null);
  const [h, setH] = useState(520);
  const lastTidy = useRef(tidy);
  const pinnedRef = useRef(pinned);
  pinnedRef.current = pinned;

  const links = useMemo<Link[]>(() => {
    const out: Link[] = [];
    for (const b of result.blocks) {
      const refs = b.parts.filter((p): p is { ref: number } => typeof p !== "string").map((p) => p.ref);
      if (refs.length) refs.forEach((r) => out.push({ key: `${b.id}:${r}`, from: `[data-ref="${b.id}:${r}"]`, to: r, kind: "plain" }));
      else result.sources.forEach((s) => out.push({ key: `${b.id}:${s.id}`, from: `[data-anchor="${b.id}"]`, to: s.id, kind: s.stance }));
    }
    return out;
  }, [result]);

  const strings = useCallback(() => {
    const b = board.current, s = svg.current;
    if (!b || !s || list) return;
    const br = b.getBoundingClientRect();
    s.querySelectorAll<SVGPathElement>("path[data-link]").forEach((p) => {
      const l = links.find((x) => x.key === p.dataset.link);
      if (!l) return;
      const a = b.querySelector<HTMLElement>(l.from), z = b.querySelector<HTMLElement>(`[data-pin="${l.to}"]`);
      if (!a || !z) return;
      const ar = a.getBoundingClientRect(), zr = z.getBoundingClientRect();
      const x1 = ar.left + ar.width / 2 - br.left, y1 = ar.top + ar.height / 2 - br.top;
      const x2 = zr.left + zr.width / 2 - br.left, y2 = zr.top + zr.height / 2 - br.top;
      const sag = Math.min(90, 24 + Math.hypot(x2 - x1, y2 - y1) * 0.16);
      p.setAttribute("d", `M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.max(y1, y2) + sag} ${x2} ${y2}`);
    });
  }, [links, list]);
  const queue = useCallback(() => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(strings);
  }, [strings]);

  // initial layout: measure each card and stack it into its column
  useLayoutEffect(() => {
    const b = board.current;
    if (!b) return;
    const cards = Array.from(b.querySelectorAll<HTMLElement>(".sc-card"));
    if (list) { cards.forEach((c) => (c.style.transform = "")); b.style.height = ""; return; }
    const W = b.clientWidth;
    const animate = tidy !== lastTidy.current;
    lastTidy.current = tidy;
    if (animate) cards.forEach((c) => c.classList.add("tidying"));
    const debate = result.mode === "debate";
    const srcW = Math.min(320, W * 0.3), gap = 20;
    const mainW = debate ? (W - srcW - gap * 4) / 2 : Math.min(560, W - srcW - gap * 3);
    const cols: Record<string, number> = { main: 0, for: 0, against: 0, src: 0 };
    const place = (el: HTMLElement, col: string, x: number, w: number) => {
      el.style.width = `${w}px`;
      const hh = el.offsetHeight;
      const y = gap + cols[col];
      cols[col] += hh + gap + (col === "src" ? 6 : 0);
      pos.current[el.dataset.id!] = { x, y };
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };
    cards.forEach((el) => {
      const id = el.dataset.id!;
      if (id.startsWith("src")) place(el, "src", W - srcW - gap, srcW);
      else if (el.dataset.side === "against") place(el, "against", gap * 2 + mainW, mainW);
      else if (debate) place(el, "for", gap, mainW);
      else place(el, "main", gap, mainW);
    });
    setH(Math.max(...Object.values(cols)) + gap * 2);
    if (animate) {
      const t0 = performance.now();
      const loop = () => {
        strings();
        if (performance.now() - t0 < 700) requestAnimationFrame(loop);
        else cards.forEach((c) => c.classList.remove("tidying"));
      };
      loop();
    }
  }, [result, list, runId, tidy]);

  // deal animation, then draw the strings, then the stamp
  useEffect(() => {
    const b = board.current;
    if (!b) return;
    setPinned({}); setFlipped({});
    const cards = b.querySelectorAll<HTMLElement>(".sc-tilt");
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      tl.fromTo(cards, { opacity: 0, y: 46, rotation: () => gsap.utils.random(-6, 6), scale: 0.94 }, { opacity: 1, y: 0, rotation: () => gsap.utils.random(-1.1, 1.1), scale: 1, duration: 0.7, stagger: { each: 0.09, onStart: () => sfx.paper(false) }, ease: "power3.out" });
      if (!list) {
        tl.add(() => { strings(); sfx.twang(0.9); });
        tl.fromTo("path[data-link]", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.8, stagger: 0.1, ease: "power2.out" }, "-=0.15");
      }
      if (result.verdict) {
        tl.fromTo(".sc-stamp", { opacity: 0, scale: 2.6, rotation: -26 }, { opacity: 1, scale: 1, rotation: -11, duration: 0.28, ease: "power4.in", onComplete: () => { sfx.stamp(); gsap.fromTo(".sc-claim", { y: 0 }, { y: 4, yoyo: true, repeat: 1, duration: 0.05 }); } }, "+=0.1");
      }
    }, b);
    return () => ctx.revert();
  }, [result, runId, list, strings]);

  useEffect(() => {
    const ro = new ResizeObserver(() => queue());
    if (board.current) ro.observe(board.current);
    return () => { ro.disconnect(); cancelAnimationFrame(raf.current); };
  }, [queue]);
  useEffect(() => { queue(); }, [h, flipped, queue]);

  // drag
  const drag = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number; el: HTMLElement } | null>(null);
  const down = (e: React.PointerEvent<HTMLElement>, id: string) => {
    if (list || (e.target as HTMLElement).closest("button,a,input")) return;
    if (id.startsWith("src") && pinnedRef.current[Number(id.slice(3))]) return;
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const p = pos.current[id] ?? { x: 0, y: 0 };
    drag.current = { id, sx: e.clientX, sy: e.clientY, ox: p.x, oy: p.y, el };
    el.classList.add("lift");
    el.style.zIndex = String(++zTop.current);
    sfx.paper(true);
  };
  const zTop = useRef(10);
  const move = (e: React.PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d) return;
    const bw = board.current!.clientWidth;
    const x = Math.max(0, Math.min(bw - d.el.offsetWidth, d.ox + e.clientX - d.sx));
    const y = Math.max(0, d.oy + e.clientY - d.sy);
    pos.current[d.id] = { x, y };
    d.el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    const need = y + d.el.offsetHeight + 24;
    if (need > (board.current!.clientHeight)) setH(need);
    queue();
  };
  const up = () => {
    const d = drag.current;
    if (!d) return;
    d.el.classList.remove("lift");
    drag.current = null;
    sfx.paper(false);
    sfx.twang(1 + Math.random() * 0.4);
  };

  // tilt toward the cursor
  const tilt = (e: React.PointerEvent<HTMLElement>) => {
    if (drag.current || list) return;
    const t = e.currentTarget.querySelector<HTMLElement>(".sc-tiltin");
    if (!t) return;
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
    t.style.setProperty("--rx", `${(-ny * 9).toFixed(2)}deg`);
    t.style.setProperty("--ry", `${(nx * 11).toFixed(2)}deg`);
  };
  const untilt = (e: React.PointerEvent<HTMLElement>) => {
    const t = e.currentTarget.querySelector<HTMLElement>(".sc-tiltin");
    t?.style.setProperty("--rx", "0deg");
    t?.style.setProperty("--ry", "0deg");
  };

  const togglePin = (id: number) => {
    setPinned((p) => { sfx.pin(!p[id]); return { ...p, [id]: !p[id] }; });
  };
  const flip = (id: number) => { sfx.flip(); setFlipped((f) => ({ ...f, [id]: !f[id] })); };
  const hover = (id: number | null) => { setHot(id); if (id !== null) sfx.tick(1.4); };

  const rated = result.sources.filter((s) => s.cred >= 0); const avg = rated.length ? Math.round(rated.reduce((a, s) => a + s.cred, 0) / rated.length) : -1;
  const pinnedSources = result.sources.filter((s) => pinned[s.id]);

  const renderBlock = (b: Block) => (
    <article key={b.id} className={`sc-card sc-main ${b.side ?? ""} ${result.verdict ? "sc-claim" : ""}`} data-id={b.id} data-side={b.side} onPointerDown={(e) => down(e, b.id)} onPointerMove={(e) => { move(e); tilt(e); }} onPointerUp={up} onPointerCancel={up} onPointerLeave={untilt}>
      <div className="sc-tilt"><div className="sc-tiltin">
        <span className={`sc-chip ${b.side === "against" ? "alt" : ""}`}>{b.label}</span>
        <p className={result.verdict ? "sc-claim-text" : "sc-text"}>
          {b.parts.map((p, i) => typeof p === "string" ? <span key={i}>{p}</span> : (
            <button key={i} className={`sc-ref ${hot === p.ref ? "hot" : ""}`} data-ref={`${b.id}:${p.ref}`} onMouseEnter={() => hover(p.ref)} onMouseLeave={() => hover(null)} onFocus={() => hover(p.ref)} onBlur={() => hover(null)} onClick={() => flip(p.ref)} aria-label={`Source ${p.ref}`}>{p.ref}</button>
          ))}
        </p>
        {result.verdict && (
          <>
            <p className="sc-why">{result.why}</p>
            <div className="sc-claim-foot"><Dial value={avg} sample={!result.live} />{avg >= 0 && <span className="sc-mini">Average source credibility{result.live ? "" : " (sample)"}</span>}</div>
            <span className={`sc-stamp v-${result.verdict.toLowerCase()}`} aria-label={`Verdict ${result.verdict}`}>{result.verdict}</span>
            <i className="sc-anchor" data-anchor={b.id} />
          </>
        )}
      </div></div>
    </article>
  );

  return (
    <div className="sc-boardwrap">
      {pinnedSources.length > 0 && (
        <div className="sc-pins" aria-live="polite"><span className="sc-mini">Pinned facts</span>{pinnedSources.map((s) => <span key={s.id} className="sc-pinchip">{s.id} · {s.title}</span>)}</div>
      )}
      <div ref={board} className={`sc-board ${list ? "is-list" : ""}`} style={list ? undefined : { height: h }}>
        {!list && (
          <svg ref={svg} className="sc-strings" aria-hidden="true">
            {links.map((l) => <path key={l.key + runId} data-link={l.key} pathLength={1} className={`sc-string ${l.kind ?? ""} ${hot === l.to ? "hot" : ""}`} />)}
          </svg>
        )}
        {result.blocks.map(renderBlock)}
        {result.sources.map((s) => (
          <article key={s.id} className={`sc-card sc-src ${pinned[s.id] ? "is-pinned" : ""} ${hot === s.id ? "hot" : ""}`} data-id={`src${s.id}`} onPointerDown={(e) => down(e, `src${s.id}`)} onPointerMove={(e) => { move(e); tilt(e); }} onPointerUp={up} onPointerCancel={up} onPointerLeave={untilt} onMouseEnter={() => hover(s.id)} onMouseLeave={() => hover(null)}>
            <div className="sc-tilt"><div className="sc-tiltin"><div className={`sc-flip ${flipped[s.id] ? "on" : ""}`}>
              <div className="sc-face front">
                <button className={`sc-pinbtn ${pinned[s.id] ? "on" : ""}`} data-pin={s.id} onClick={() => togglePin(s.id)} aria-pressed={!!pinned[s.id]} aria-label={pinned[s.id] ? "Unpin" : "Pin this source"} />
                <p className="sc-domain"><span className="sc-num">{s.id}</span>{s.domain}</p>
                <h4>{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> : s.title}</h4>
                <div className="sc-meta"><span className="sc-chip">{s.kind}</span>{s.stance && result.mode === "fact" && <span className={`sc-chip st-${s.stance}`}>{stanceLabel(s.stance)}</span>}</div>
                <div className="sc-foot"><Dial value={s.cred} sample={!result.live} /><button className="sc-link" onClick={() => flip(s.id)}>Excerpt ↻</button></div>
              </div>
              <div className="sc-face back">
                <span className="sc-mini">Excerpt{result.live ? "" : " · sample"}</span>
                <p className="sc-excerpt">{s.excerpt ? `“${s.excerpt}”` : "No excerpt was returned for this source. Open the link to read it."}</p>
                <button className="sc-link" onClick={() => flip(s.id)}>Back ↻</button>
              </div>
            </div></div></div>
          </article>
        ))}
      </div>
      <div className="sc-handoff">
        <span className="sc-mini">Hand off this result</span>
        <button className="sc-btn" onClick={() => onHandoff("quill")}>Send to Quill</button>
        <button className="sc-btn" onClick={() => onHandoff("forge")}>Send to Forge</button>
        <button className="sc-btn ghost" onClick={() => onHandoff("kronos")}>Save to Kronos</button>
      </div>
    </div>
  );
}
