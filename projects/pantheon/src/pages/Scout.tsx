import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { DEBATE, SCOUT_CLAIMS, SCOUT_SOURCES, SCOUT_STEPS } from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";
import { geometry, paint } from "../lib/proofField";

/* ─────────────────────────────────────────────────────────────
   the proof field — bare wood, moss grows under the cursor
   ───────────────────────────────────────────────────────────── */

type Stamp = { x: number; y: number; strength: number; born: number };

function ProofField({
  active,
  onNear,
  onRevealed,
}: {
  active: number;
  onNear: (i: number) => void;
  onRevealed: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  activeRef.current = active;
  const nearRef = useRef(onNear);
  nearRef.current = onNear;
  const revealed = useRef(false);
  const onRevealedRef = useRef(onRevealed);
  onRevealedRef.current = onRevealed;

  useEffect(() => {
    const cvs = canvas.current;
    const box = host.current;
    if (!cvs || !box) return;
    const ctx = cvs.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touch = window.matchMedia("(hover: none)").matches;

    let dpr = Math.min(1.5, window.devicePixelRatio || 1);
    let W = 0;
    let H = 0;
    let geo = geometry(800, 600);
    let base: HTMLCanvasElement | null = null;
    let moss: HTMLCanvasElement | null = null;
    let layer: HTMLCanvasElement | null = null;
    let maskC: HTMLCanvasElement | null = null;
    let maskCtx: CanvasRenderingContext2D | null = null;
    let brush: HTMLCanvasElement | null = null;
    let block = reduce ? 1 : 64;
    const stamps: Stamp[] = [];
    let lastX = 0;
    let lastY = 0;
    let travel = 0;
    let hasPointer = false;
    let idleAt = 0;
    let raf = 0;

    const make = (w: number, h: number) => {
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(w));
      c.height = Math.max(1, Math.round(h));
      return c;
    };

    const build = () => {
      const r = box.getBoundingClientRect();
      W = Math.max(320, r.width);
      H = Math.max(320, r.height);
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      cvs.width = Math.round(W * dpr);
      cvs.height = Math.round(H * dpr);
      geo = geometry(W, H);

      base = make(W * dpr, H * dpr);
      moss = make(W * dpr, H * dpr);
      layer = make(W * dpr, H * dpr);
      maskC = make(Math.max(1, W * 0.5), Math.max(1, H * 0.5));
      maskCtx = maskC.getContext("2d");

      const bctx = base.getContext("2d");
      const mctx = moss.getContext("2d");
      if (bctx) {
        bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        paint(bctx, geo, "bare");
      }
      if (mctx) {
        mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        paint(mctx, geo, "moss");
      }

      // brush sprite (mask space is half size)
      const R = Math.max(96, Math.min(W, H) * 0.26);
      const rr = Math.round(R * 0.5);
      brush = make(rr * 2, rr * 2);
      const br = brush.getContext("2d");
      if (br) {
        const grad = br.createRadialGradient(rr, rr, 0, rr, rr, rr);
        grad.addColorStop(0, "rgba(0,0,0,1)");
        grad.addColorStop(0.45, "rgba(0,0,0,0.85)");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        br.fillStyle = grad;
        br.fillRect(0, 0, rr * 2, rr * 2);
      }

      if (touch) block = 1;
    };
    build();

    const ro = new ResizeObserver(() => build());
    ro.observe(box);

    const onMove = (e: PointerEvent) => {
      const r = box.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      if (!hasPointer) {
        lastX = px;
        lastY = py;
        hasPointer = true;
      }
      // proximity to a claim node → lights the matching register row
      let best = -1;
      let bestD = 110;
      geo.nodes.forEach((n, i) => {
        const d = Math.hypot(n.x - px, n.y - py);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (best >= 0) nearRef.current(best);
      if (!revealed.current) {
        revealed.current = true;
        onRevealedRef.current();
      }
      lastX = px;
      lastY = py;
      idleAt = performance.now();
    };
    const onLeave = () => {
      hasPointer = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerout", onLeave);

    const draw = () => {
      const now = performance.now();
      const d = now / 1000;

      // stamps: one every 0.12 * R of travel while moving, one per 50 ms while resting
      if (hasPointer && !touch) {
        const R = Math.max(96, Math.min(W, H) * 0.26);
        const step = R * 0.12;
        const dx = lastX - (stamps.length ? stamps[stamps.length - 1].x : lastX);
        const dy = lastY - (stamps.length ? stamps[stamps.length - 1].y : lastY);
        const dist = Math.hypot(dx, dy);
        if (dist >= step) {
          for (let dd = step; dd <= dist; dd += step) {
            stamps.push({
              x: (stamps.length ? stamps[stamps.length - 1].x : lastX) + (dx * dd) / dist,
              y: (stamps.length ? stamps[stamps.length - 1].y : lastY) + (dy * dd) / dist,
              strength: 0.5,
              born: d,
            });
          }
          travel = 0;
        }
        if (now - idleAt > 50) {
          stamps.push({ x: lastX, y: lastY, strength: 0.25, born: d });
          idleAt = now;
        }
      }

      if (maskCtx && maskC && brush) {
        maskCtx.clearRect(0, 0, maskC.width, maskC.height);
        const R = Math.max(96, Math.min(W, H) * 0.26);
        const rr = Math.round(R * 0.5);
        for (let i = stamps.length - 1; i >= 0; i--) {
          const s = stamps[i];
          const a = s.strength * Math.exp(-(d - s.born) / 1.1);
          if (a < 0.004) {
            stamps.splice(i, 1);
            continue;
          }
          maskCtx.globalAlpha = Math.min(1, a);
          maskCtx.drawImage(brush, s.x * 0.5 - rr, s.y * 0.5 - rr);
        }
        maskCtx.globalAlpha = 1;
      }

      const lctx = layer?.getContext("2d");
      if (lctx && layer && moss && maskC && base) {
        lctx.setTransform(1, 0, 0, 1, 0, 0);
        lctx.clearRect(0, 0, layer.width, layer.height);
        if (touch) {
          lctx.drawImage(moss, 0, 0);
        } else {
          lctx.drawImage(moss, 0, 0);
          lctx.globalCompositeOperation = "destination-in";
          lctx.drawImage(maskC, 0, 0, layer.width, layer.height);
          lctx.globalCompositeOperation = "source-over";
        }

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, cvs.width, cvs.height);
        if (block > 1.5) {
          const tw = Math.max(1, Math.round(cvs.width / block));
          const th = Math.max(1, Math.round(cvs.height / block));
          const tiny = make(tw, th);
          const tctx = tiny.getContext("2d");
          if (tctx) {
            tctx.drawImage(base, 0, 0, tw, th);
            tctx.drawImage(layer, 0, 0, tw, th);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(tiny, 0, 0, cvs.width, cvs.height);
            ctx.imageSmoothingEnabled = true;
          }
        } else {
          ctx.drawImage(base, 0, 0);
          ctx.drawImage(layer, 0, 0);
        }

        // the active node always shows a ring, regardless of moss
        const n = geo.nodes[activeRef.current];
        if (n) {
          const t = 0.5 + 0.5 * Math.sin(d * 2.4);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.beginPath();
          ctx.arc(n.x, n.y, 16 + t * 4, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255,255,255,${0.34 + t * 0.4})`;
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(n.x, n.y, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = "#ffffff";
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerout", onLeave);
    };
  }, []);

  return (
    <div className="sc-field" ref={host} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   the room
   ───────────────────────────────────────────────────────────── */

const VERDICT: Record<string, { label: string; tone: string }> = {
  supported: { label: "supported", tone: "sc-verdict--ok" },
  disputed: { label: "disputed", tone: "sc-verdict--warn" },
  weak: { label: "weak", tone: "sc-verdict--warn" },
  unsupported: { label: "rejected", tone: "sc-verdict--bad" },
};

const splitChars = (text: string) =>
  text.split("").map((c, i) => (
    <span key={i} style={{ animationDelay: `${1.28 + i * 0.032}s` }}>{c === " " ? "\u00a0" : c}</span>
  ));

export function Scout() {
  const { play } = useSound();
  const { push } = useToasts();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<string | null>("c1");
  const [running, setRunning] = useState(false);
  const [lit, setLit] = useState(SCOUT_STEPS.length);
  const [pre, setPre] = useState<"in" | "out" | "done">("in");
  const [pct, setPct] = useState(0);
  const [hintGone, setHintGone] = useState(false);
  const timers = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }, []);

  // preloader: plays once per browser session
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || sessionStorage.getItem("scout.pre") === "1") {
      setPre("done");
      setPct(100);
      return;
    }
    sessionStorage.setItem("scout.pre", "1");
    const start = performance.now();
    let raf = 0;
    const step = () => {
      const t = Math.min(1, (performance.now() - start) / 1050);
      setPct(Math.round(t * 100));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const out = window.setTimeout(() => setPre("out"), 1250);
    const done = window.setTimeout(() => setPre("done"), 1800);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(out);
      window.clearTimeout(done);
    };
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const run = () => {
    if (running) return;
    play("click");
    setRunning(true);
    setLit(0);
    clearTimers();
    SCOUT_STEPS.forEach((_, i) => {
      const t = window.setTimeout(() => {
        setLit(i + 1);
        play("tick");
      }, 320 + i * 380);
      timers.current.push(t);
    });
    const end = window.setTimeout(() => {
      setRunning(false);
      play("success");
      push("run complete · 14 pages scanned · 17 claims kept", "#17242b");
    }, 320 + SCOUT_STEPS.length * 380);
    timers.current.push(end);
  };

  const ask = () => {
    if (!q.trim()) {
      play("error");
      push("ask a question or paste a claim", "#17242b");
      return;
    }
    play("transfer");
    push(`scouting “${q.length > 42 ? q.slice(0, 42) + "…" : q}”`, "#17242b");
    setQ("");
    run();
    window.setTimeout(() => {
      document.getElementById("register")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 900);
  };

  const totalSources = useMemo(() => SCOUT_SOURCES.length, []);
  const good = SCOUT_CLAIMS.filter((c) => c.verdict === "supported").length;

  return (
    <div className="sc-sky">
      <div className="sc-sky__bg" />

      {pre !== "done" && (
        <div className={`sc-pre ${pre === "out" ? "is-out" : ""}`} onClick={() => setPre("out")}>
          <span className="sc-pre__tag">scout</span>
          <span className="sc-pre__n">{String(pct).padStart(2, "0")}</span>
        </div>
      )}

      <section className="sc-hero">
        <ProofField
          active={active}
          onNear={(i) => setActive(i)}
          onRevealed={() => {
            setHintGone(true);
            play("chime");
          }}
        />

        <header className="sc-nav">
          <div className="sc-brand">
            scout<span>evidence, not vibes</span>
          </div>
          <nav className="sc-pill sc-nav__links">
            <a className="sc-navlink is-on" href="#register">Register</a>
            <a className="sc-navlink" href="#run">Run</a>
            <a className="sc-navlink" href="#debate">Debate</a>
            <a className="sc-navlink" href="#sources">Sources</a>
          </nav>
          <div className="sc-nav__r">
            <button
              className="sc-menu"
              onClick={() => { play("click"); window.dispatchEvent(new Event("pantheon:palette")); }}
              onMouseEnter={() => play("hover")}
            >
              menu
            </button>
          </div>
        </header>

        <div className="sc-headline">
          <h1 className="sc-h1">
            <span className="sc-h1__serif">{splitChars("Every claim")}</span>
            <span className="sc-h1__sans">{splitChars("tells a story.")}</span>
          </h1>
        </div>

        <p className="sc-lead">
          <i>SCOUT</i> turns a question into sourced claims — each one carrying its verdict, its
          confidence and the page it came from. Nothing arrives without a receipt.
        </p>

        <div className="sc-ask">
          <span className="sc-ask__label"><i />ask scout · or paste a claim</span>
          <div className="sc-glass">
            <input
              value={q}
              onChange={(e) => { setQ(e.target.value); if (e.target.value.length % 4 === 0) play("type"); }}
              onKeyDown={(e) => { if (e.key === "Enter") ask(); }}
              placeholder="Is the dark-store model actually profitable in Tier-2 cities?"
              aria-label="Ask Scout"
            />
            <button
              className={`sc-glass__go ${running ? "is-busy" : ""}`}
              onClick={ask}
              onMouseEnter={() => play("hover")}
              aria-label="Run the query"
            >
              <ArrowRight size={17} strokeWidth={1.8} />
            </button>
          </div>
        </div>

        <div className="sc-action">
          <p className="sc-action__p">
            Claims get weaker, stronger or rejected as the corpus grows. Disputes stay visible
            instead of being averaged away into one confident paragraph.
          </p>
          <div className="sc-ctas">
            <button className="sc-cta" onClick={run} onMouseEnter={() => play("hover")}>
              {running ? "scanning…" : "Begin a run"}
            </button>
          </div>
        </div>

        <div className="sc-footbar">
          <i>↓</i>
          <span>Scroll to the register</span>
          <span className="sc-footbar__sep">·</span>
          <span>{totalSources} sources · {SCOUT_CLAIMS.length} claims</span>
        </div>

        <span className={`sc-field__hint ${hintGone ? "is-gone" : ""}`}>
          move your cursor across the log — proof grows where you look
        </span>
      </section>

      {/* ── below the fold ─────────────────────────────── */}
      <section className="sc-deep" id="register">
        <div className="sc-wrap">
          <div className="sc-sech">
            <h2 className="sc-sech__t">
              the <em>register</em>
            </h2>
            <span className="sc-sech__k">
              {good} supported · {SCOUT_CLAIMS.length - good} contested · {totalSources} sources
            </span>
          </div>

          <div className="sc-reg">
            <div className="sc-rows">
              {SCOUT_CLAIMS.map((c, i) => {
                const v = VERDICT[c.verdict];
                const isOpen = open === c.id;
                const src = SCOUT_SOURCES.find((s) => s.id === c.sources[0]);
                const [before, after] = c.emphasis ? c.text.split(c.emphasis) : [c.text, ""];
                return (
                  <button
                    key={c.id}
                    className={`sc-row ${active === i ? "is-on" : ""}`}
                    onClick={() => { setOpen(isOpen ? null : c.id); setActive(i); play("open"); }}
                    onMouseEnter={() => { setActive(i); play("hover"); }}
                  >
                    <span className="sc-row__i">{String(i + 1).padStart(2, "0")}</span>
                    <span className="sc-row__claim">
                      {before}
                      {c.emphasis && <mark>{c.emphasis}</mark>}
                      {after}
                      <span className="sc-row__meta">
                        <span className={`sc-verdict ${v.tone}`}>{v.label}</span>
                        <span className="sc-conf">
                          {Array.from({ length: 10 }).map((_, k) => (
                            <i key={k} className={k < Math.round(c.confidence * 10) ? "on" : ""} />
                          ))}
                          <span style={{ marginLeft: 4, opacity: 0.8 }}>{c.confidence.toFixed(2)}</span>
                        </span>
                        <span className="sc-srcs">
                          {c.sources.map((s) => <span key={s}>[{s}]</span>)}
                        </span>
                      </span>
                    </span>
                    <span className="sc-row__i" style={{ opacity: isOpen ? 1 : 0.4 }}>
                      {isOpen ? "−" : "+"}
                    </span>

                    {isOpen && src && (
                      <span className="sc-quote">
                        <b>{src.dom}</b> — “{src.quote}” <br />
                        <span style={{ opacity: 0.6 }}>
                          {src.title} · fetched {src.fetched} · entailment {src.score.toFixed(2)}
                        </span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <aside className="sc-side">
              <div className="sc-panel" id="run">
                <div className="sc-panel__h">
                  <span>this run</span>
                  <span>{lit}/{SCOUT_STEPS.length}</span>
                </div>
                <div className="sc-steps">
                  {SCOUT_STEPS.map((s, i) => (
                    <div key={s.label} className={`sc-step ${i < lit ? "is-lit" : ""}`}>
                      <span className="sc-step__d" />
                      <span>{s.label}</span>
                      <span className="sc-step__t">{s.t}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="sc-panel">
                <div className="sc-panel__h"><span>hand off</span></div>
                <div className="sc-ports">
                  <button
                    className="sc-port"
                    onClick={() => { play("transfer"); push("a1 → Quill · every claim and source bundled", "#17242b"); }}
                    onMouseEnter={() => play("hover")}
                  >
                    derive → quill <ArrowUpRight size={11} />
                  </button>
                  <button
                    className="sc-port"
                    onClick={() => { play("transfer"); push("deck.spec written → Forge", "#17242b"); }}
                    onMouseEnter={() => play("hover")}
                  >
                    derive → forge <ArrowUpRight size={11} />
                  </button>
                </div>
              </div>
            </aside>
          </div>

          {/* debate */}
          <div className="sc-debate" id="debate">
            <div className="sc-sech">
              <h2 className="sc-sech__t">
                prepare the <em>argument</em>
              </h2>
              <span className="sc-sech__k">motion · both sides sourced</span>
            </div>
            <p className="sc-motion">
              “<em>{DEBATE.motion}</em>”
            </p>
            <div className="sc-cols">
              <div className="sc-side-card sc-side-card--for">
                <div className="sc-side-card__h"><span>for</span><span>{DEBATE.forPoints.length} points</span></div>
                {DEBATE.forPoints.map((p) => (
                  <div key={p.p} className="sc-pt">
                    <span>{p.p}</span>
                    <span className="sc-pt__s">[{p.src}]</span>
                  </div>
                ))}
              </div>
              <div className="sc-side-card sc-side-card--against">
                <div className="sc-side-card__h"><span>against</span><span>{DEBATE.againstPoints.length} points</span></div>
                {DEBATE.againstPoints.map((p) => (
                  <div key={p.p} className="sc-pt">
                    <span>{p.p}</span>
                    <span className="sc-pt__s">[{p.src}]</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="sc-cols" style={{ marginTop: "calc(10 * var(--u))" }}>
              {DEBATE.rebuttals.map((r) => (
                <div key={r.p} className="sc-side-card">
                  <div className="sc-side-card__h"><span>rebuttal</span><span>[{r.src}]</span></div>
                  <div className="sc-pt" style={{ borderBottom: 0 }}>
                    <span>{r.p}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* sources */}
          <div className="sc-sources" id="sources">
            <div className="sc-sech">
              <h2 className="sc-sech__t">
                the <em>corpus</em>
              </h2>
              <span className="sc-sech__k">archived · quoted · scored</span>
            </div>
            <div className="sc-chips">
              {SCOUT_SOURCES.map((s) => (
                <button
                  key={s.id}
                  className="sc-chip"
                  onClick={() => { play("open"); push(`[${s.id}] ${s.dom} · opened at the quote`, "#17242b"); }}
                  onMouseEnter={() => play("hover")}
                >
                  <span className="sc-chip__d">
                    <span>[{s.id}] {s.dom}</span>
                    <span style={{ opacity: 0.6 }}>{s.score.toFixed(2)}</span>
                  </span>
                  <span className="sc-chip__q">{s.title}</span>
                  <span className="sc-chip__m">fetched {s.fetched}</span>
                </button>
              ))}
            </div>

            <div className="sc-end">
              <span>scout · corpus_2026_12 · 11 snapshots</span>
              <span>every claim carries its receipt</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
