import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useMotionValueEvent, useScroll } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { WORLDS, type WorldMeta } from "../lib/worlds";
import { useSound } from "../hooks/useSound";

const ROOMS = WORLDS.filter((w) => w.id !== "home");

const ROLE: Record<string, string> = {
  scout: "Answers with receipts",
  quill: "Every register, one desk",
  forge: "Spec in, artifact out",
  kronos: "Plan against actual",
  study: "Keywords become notes",
  atlas: "Every technique in the repo",
};

const STATE: Record<string, string> = {
  scout: "9 sources · 2 claims disputed",
  quill: "1 draft · 1,240 words",
  forge: "11 slides · rendering",
  kronos: "4h 11m of 5h 15m",
  study: "38 cards due · 12 overdue",
  atlas: "308 entries · 35 wired",
};

/** small live drawings, one per room — each is pure CSS animation */
function RoomArt({ id }: { id: WorldMeta["id"] }) {
  if (id === "scout") {
    return (
      <div className="art art--scout" aria-hidden="true">
        <span className="as__sun" />
        <span className="as__cloud as__cloud--1" />
        <span className="as__cloud as__cloud--2" />
        <span className="as__horizon" />
        <span className="as__ping as__ping--1" />
        <span className="as__ping as__ping--2" />
        <span className="as__grid" />
      </div>
    );
  }
  if (id === "quill") {
    return (
      <div className="art art--quill" aria-hidden="true">
        <span className="aq__rule aq__rule--1" />
        <span className="aq__rule aq__rule--2" />
        <span className="aq__rule aq__rule--3" />
        <span className="aq__rule aq__rule--4" />
        <span className="aq__stroke" />
        <span className="aq__nib" />
      </div>
    );
  }
  if (id === "forge") {
    return (
      <div className="art art--forge" aria-hidden="true">
        <span className="af__heat" />
        <span className="af__plate" />
        <span className="af__sparks">
          {Array.from({ length: 14 }).map((_, i) => (
            <i key={i} style={{ "--i": i } as CSSProperties} />
          ))}
        </span>
        <span className="af__beam" />
      </div>
    );
  }
  if (id === "kronos") {
    return (
      <div className="art art--kronos" aria-hidden="true">
        <span className="ak__dial" />
        <span className="ak__ticks" />
        <span className="ak__hand ak__hand--h" />
        <span className="ak__hand ak__hand--m" />
        <span className="ak__orbit" />
      </div>
    );
  }
  if (id === "study") {
    return (
      <div className="art art--study" aria-hidden="true">
        <span className="ad__sheet ad__sheet--1" />
        <span className="ad__sheet ad__sheet--2" />
        <span className="ad__chip ad__chip--1" />
        <span className="ad__chip ad__chip--2" />
        <span className="ad__chip ad__chip--3" />
        <span className="ad__cursor" />
      </div>
    );
  }
  return (
    <div className="art art--atlas" aria-hidden="true">
      <span className="aa__shelf aa__shelf--1" />
      <span className="aa__shelf aa__shelf--2" />
      <span className="aa__shelf aa__shelf--3" />
      <span className="aa__card aa__card--1" />
      <span className="aa__card aa__card--2" />
      <span className="aa__sweep" />
    </div>
  );
}

export function Rooms() {
  const nav = useNavigate();
  const { play, portal } = useSound();
  const [i, setI] = useState(0);
  const [inView, setInView] = useState(false);
  const pin = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);

  const { scrollYProgress } = useScroll({ target: pin, offset: ["start start", "end end"] });

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (drag.current) return;
    const safe = Number.isFinite(p) ? Math.max(0, Math.min(1, p)) : 0;
    const next = Math.round(safe * (ROOMS.length - 1));
    setI((cur) => (cur === next ? cur : next));
  });

  useEffect(() => {
    const el = pin.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") { e.preventDefault(); setI((v) => Math.min(ROOMS.length - 1, v + 1)); play("tick"); }
      if (e.key === "ArrowLeft") { e.preventDefault(); setI((v) => Math.max(0, v - 1)); play("tick"); }
      if (e.key === "Enter") { portal(); nav(ROOMS[i].route); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inView, i, nav, play, portal]);

  const go = (delta: number) => {
    setI((v) => Math.max(0, Math.min(ROOMS.length - 1, v + delta)));
    play("tick");
  };

  const open = (w: WorldMeta) => {
    portal();
    nav(w.route);
  };

  return (
    <section className="rooms" ref={pin} id="rooms" aria-label="The six rooms">
      <div className="rooms__pin" ref={stage}>
        <header className="rooms__head" data-rv>
          <div className="sec__eyebrow">
            <span className="sec__num">01</span>
            <span>the six rooms</span>
          </div>
          <h2 className="rooms__title">
            One spine. <em>Six rooms.</em>
          </h2>
          <p className="rooms__lede">
            Scroll, drag or use the arrow keys. Every room is a place with its own
            instrument, its own light and its own way of remembering.
          </p>
        </header>

        <div
          className="rooms__stage"
          onPointerDown={(e) => {
            drag.current = { x: e.clientX, moved: false };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            if (!d.moved && Math.abs(e.clientX - d.x) > 46) {
              d.moved = true;
              go(e.clientX < d.x ? 1 : -1);
              d.x = e.clientX;
            }
          }}
          onPointerUp={() => { drag.current = null; }}
          onPointerCancel={() => { drag.current = null; }}
        >
          {ROOMS.map((w, n) => {
            const off = n - i;
            const abs = Math.abs(off);
            return (
              <article
                key={w.id}
                className={`rcard rcard--${w.id} ${off === 0 ? "is-on" : ""} ${off < 0 ? "is-left" : off > 0 ? "is-right" : ""}`}
                style={{
                  "--x": `${off * 56}%`,
                  "--z": `${-Math.min(600, abs * 150)}px`,
                  "--ry": `${off * -15}deg`,
                  "--sc": `${Math.max(0.72, 1 - abs * 0.08)}`,
                  "--op": `${Math.max(0, 1 - abs * 0.3)}`,
                  zIndex: 20 - abs,
                } as CSSProperties}
                aria-hidden={abs > 2}
                onPointerUp={(e) => {
                  if ((e.target as HTMLElement).closest("button")) return;
                  if (drag.current?.moved) return;
                  if (off === 0) { open(w); return; }
                  setI(n);
                  play("tick");
                }}
              >
                <div className="rcard__art">
                  <RoomArt id={w.id} />
                  <span className="rcard__veil" />
                  <span className="rcard__no">{String(n + 1).padStart(2, "0")}</span>
                  <span className="rcard__sigil">{w.sigil}</span>
                </div>

                <div className="rcard__body">
                  <span className="rcard__kicker">{w.kicker}</span>
                  <h3 className="rcard__name">{w.name}</h3>
                  <p className="rcard__vibe">{w.vibe}</p>
                  <dl className="rcard__meta">
                    <div>
                      <dt>role</dt>
                      <dd>{ROLE[w.id]}</dd>
                    </div>
                    <div>
                      <dt>now</dt>
                      <dd>{STATE[w.id]}</dd>
                    </div>
                  </dl>
                  <div className="rcard__acts">
                    <button
                      type="button"
                      className="btn btn--solid"
                      onClick={(e) => { e.stopPropagation(); open(w); }}
                      onPointerDown={(e) => e.stopPropagation()}
                    >
                      Enter {w.name} <ArrowUpRight size={13} />
                    </button>
                    <span className="rcard__skills">
                      {w.skills.slice(0, 2).map((s) => (
                        <span key={s} className="tag">{s}</span>
                      ))}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <footer className="rooms__foot" data-rv>
          <button type="button" className="circ" onClick={() => go(-1)} aria-label="Previous room">
            <ArrowLeft size={15} />
          </button>
          <div className="rooms__dots" role="tablist" aria-label="Rooms">
            {ROOMS.map((w, n) => (
              <button
                key={w.id}
                type="button"
                role="tab"
                aria-selected={n === i}
                className={`dot ${n === i ? "is-on" : ""}`}
                onClick={() => { setI(n); play("tick"); }}
                onPointerEnter={() => play("hover")}
              >
                <i />
                <span>{String(n + 1).padStart(2, "0")}</span>
              </button>
            ))}
          </div>
          <button type="button" className="circ" onClick={() => go(1)} aria-label="Next room">
            <ArrowRight size={15} />
          </button>
          <span className="rooms__count">
            {String(i + 1).padStart(2, "0")} / 06
          </span>
        </footer>
      </div>
    </section>
  );
}
