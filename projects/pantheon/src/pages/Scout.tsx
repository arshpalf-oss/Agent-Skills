import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Crosshair, Play, RotateCcw } from "lucide-react";
import { DEBATE, SCOUT_CLAIMS, SCOUT_SOURCES, SCOUT_STEPS } from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";
import { OrbStatus } from "../components/Orb";

type Tab = "topology" | "register" | "debate";

const VERDICT_LABEL = {
  supported: "SUPPORTED",
  disputed: "DISPUTED",
  weak: "WEAK",
  unsupported: "REJECTED",
} as const;

const VERDICT_TONE = {
  supported: "s-v--ok",
  disputed: "s-v--warn",
  weak: "s-v--warn",
  unsupported: "s-v--bad",
} as const;

/** node geometry for the exploded claim graph */
const NODES = [
  { claim: 0, cx: 300, cy: 258, r: 4.5, label: "NODE_A", lx: 300, ly: 276 },
  { claim: 1, cx: 396, cy: 236, r: 3.5, label: "NODE_B", lx: 396, ly: 222 },
  { claim: 2, cx: 502, cy: 256, r: 4.5, label: "NODE_C", lx: 502, ly: 274 },
  { claim: 3, cx: 566, cy: 272, r: 3.5, label: "NODE_D", lx: 566, ly: 290 },
  { claim: 4, cx: 400, cy: 292, r: 5.5, label: "INDEX_CORE", lx: 400, ly: 312 },
];

export function Scout() {
  const { play } = useSound();
  const { push } = useToasts();
  const [tab, setTab] = useState<Tab>("topology");
  const [active, setActive] = useState(0);
  const [running, setRunning] = useState(false);
  const [lit, setLit] = useState(SCOUT_CLAIMS.length);
  const [log, setLog] = useState<string[]>([
    ["00:01", "corpus indexed · 11 snapshots"],
    ["00:02", "entailment pass · 3 weakened"],
    ["00:04", "citations resolved from corpus"],
  ].map(([t, m]) => `${t}|${m}`) as unknown as string[]);
  const [cmd, setCmd] = useState("");
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  const run = () => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    setRunning(true);
    setLit(0);
    setLog([]);
    play("whoosh");
    SCOUT_STEPS.forEach((s, i) => {
      const id = window.setTimeout(() => {
        setLit(i + 1);
        setLog((l) => [...l.slice(-6), `0${i + 1}.${i}|${s.label.toLowerCase()}`]);
        play("tick");
        if (i === SCOUT_STEPS.length - 1) {
          setRunning(false);
          play("success");
          push("Run complete · 17 claims kept, 3 weakened, 1 rejected", "#8ff0ff");
        }
      }, 360 * (i + 1));
      timers.current.push(id);
    });
  };

  const claim = SCOUT_CLAIMS[active];
  const checked = SCOUT_CLAIMS.filter((c) => c.verdict === "supported").length;

  const submitCmd = () => {
    if (!cmd.trim()) { play("error"); return; }
    play("click");
    push(`Claim queued · entailment pass · “${cmd.slice(0, 34)}…”`, "#8ff0ff");
    setCmd("");
  };

  return (
    <div className="s-room">
      <div className="s-frame">
        {/* ── top ─────────────────────────────────────────── */}
        <header className="s-top">
          <div className="s-id">
            <span className="s-id__code">signal_room_v3.1 · verification instrument</span>
            <span className="s-id__name">Scout</span>
          </div>

          <nav className="s-tabs" aria-label="Scout views">
            {([
              ["topology", "topology"],
              ["register", "claim register"],
              ["debate", "debate layer"],
            ] as [Tab, string][]).map(([id, label]) => (
              <button
                key={id}
                className={`s-tab ${tab === id ? "is-on" : ""}`}
                onClick={() => { setTab(id); play("tick"); }}
                aria-pressed={tab === id}
              >
                <span className="s-tab__dot" />
                {label}
              </button>
            ))}
          </nav>

          <div className="s-stress">
            <span className="s-stress__label">node stress</span>
            <span className="s-stress__bars" aria-hidden="true"><i /><i /><i /><i /></span>
          </div>
        </header>

        {/* ── body ────────────────────────────────────────── */}
        <div className="s-body">
          <section className="s-stage" aria-label="Claim topology">
            <span className="s-stage__tag">fig. 01 · exploded claim graph</span>

            {tab === "debate" ? (
              <div style={{ padding: "46px 22px 40px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, height: "100%" }}>
                {[
                  { key: "for", head: "for · the motion", points: DEBATE.forPoints, tone: "#9fe8c8" },
                  { key: "against", head: "against · steel-manned", points: DEBATE.againstPoints, tone: "#ff8b7a" },
                ].map((col) => (
                  <div key={col.key} style={{ borderTop: `1px solid ${col.tone}44`, paddingTop: 10 }}>
                    <div style={{ fontSize: 8.5, letterSpacing: "0.24em", textTransform: "uppercase", color: col.tone, marginBottom: 12 }}>
                      {col.head}
                    </div>
                    {col.points.map((p, i) => (
                      <div key={p.p} style={{ display: "grid", gridTemplateColumns: "22px 1fr", gap: 8, padding: "9px 0", borderBottom: "1px dotted rgba(140,190,205,0.18)" }}>
                        <span style={{ fontSize: 8, color: "var(--s-faint)", letterSpacing: "0.14em" }}>
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span style={{ fontSize: 11.5, lineHeight: 1.5, color: "#b9c6cb" }}>
                          {p.p}
                          <span style={{ color: "var(--s-accent)", opacity: 0.7 }}> [{p.src}]</span>
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
                <div style={{ gridColumn: "1 / -1", borderTop: "1px solid rgba(140,190,205,0.16)", paddingTop: 10, marginTop: 4 }}>
                  <div style={{ fontSize: 8.5, letterSpacing: "0.24em", textTransform: "uppercase", color: "var(--s-faint)", marginBottom: 8 }}>
                    motion
                  </div>
                  <div style={{ fontFamily: "var(--sans)", fontSize: 16, lineHeight: 1.4, color: "#eaf8fb" }}>
                    “{DEBATE.motion}”
                  </div>
                </div>
              </div>
            ) : (
              <svg className="s-wire" viewBox="0 0 800 520" preserveAspectRatio="xMidYMid meet" aria-label="Exploded claim graph">
                {/* centre axis */}
                <line className="s-wire__axis" x1="400" y1="30" x2="400" y2="490" />

                {/* plane 1 — process engine */}
                <polygon className="s-wire__plane" points="400,55 610,110 400,165 190,110" />
                <line className="s-wire__dash" x1="400" y1="55" x2="400" y2="165" />
                <line className="s-wire__dash" x1="190" y1="110" x2="610" y2="110" />
                <rect x="331" y="96" width="9" height="9" fill="none" stroke="rgba(140,190,205,0.5)" strokeWidth="0.8" />
                <rect x="461" y="96" width="9" height="9" fill="none" stroke="rgba(140,190,205,0.5)" strokeWidth="0.8" />
                <rect x="395" y="123" width="10" height="10" transform="rotate(45 400 128)" fill="none" stroke="#8ff0ff" strokeWidth="0.9" />
                <text className="s-wire__label" x="400" y="186" textAnchor="middle">process_engine</text>

                {/* plane 2 — claims */}
                <polygon className="s-wire__plane" points="400,203 650,265 400,327 150,265" />
                <line className="s-wire__dash" x1="400" y1="203" x2="400" y2="327" />
                <line className="s-wire__dash" x1="150" y1="265" x2="650" y2="265" />
                <text className="s-wire__label" x="400" y="218" textAnchor="middle">meta_ref</text>

                {/* connectors from engine to claim nodes */}
                {NODES.slice(0, 4).map((n) => (
                  <line key={`c-${n.label}`} className="s-wire__dash" x1="400" y1="128" x2={n.cx} y2={n.cy} />
                ))}

                {NODES.map((n, i) => {
                  const on = active === i;
                  const litNow = i < lit || !running;
                  return (
                    <g
                      key={n.label}
                      className={`s-wire__node ${on ? "is-on" : ""}`}
                      onClick={() => { setActive(i); play("tick"); }}
                      style={{ cursor: "pointer" }}
                    >
                      <circle
                        cx={n.cx} cy={n.cy} r={n.r}
                        fill={on ? "#8ff0ff" : "none"}
                        stroke={on ? "#8ff0ff" : litNow ? "rgba(140,190,205,0.75)" : "rgba(140,190,205,0.25)"}
                        strokeWidth="0.9"
                      />
                      {on && <circle cx={n.cx} cy={n.cy} r={n.r + 7} fill="none" stroke="#8ff0ff" strokeWidth="0.5" opacity="0.45" />}
                      <text className={`s-wire__label ${on ? "is-on" : ""}`} x={n.lx} y={n.ly} textAnchor="middle">
                        {n.label}
                      </text>
                    </g>
                  );
                })}

                {/* plane 3 — sources */}
                <polygon className="s-wire__plane" points="400,363 600,415 400,467 200,415" />
                <line className="s-wire__dash" x1="200" y1="415" x2="600" y2="415" />
                {[
                  { x: 320, y: 400, l: "src_01" },
                  { x: 480, y: 400, l: "src_02" },
                  { x: 400, y: 440, l: "src_03" },
                ].map((s) => (
                  <g key={s.l}>
                    <rect x={s.x - 6} y={s.y - 6} width="12" height="12" rx="2.5" fill="none" stroke="rgba(140,190,205,0.45)" strokeWidth="0.8" />
                    <text className="s-wire__label" x={s.x} y={s.y + 20} textAnchor="middle">{s.l}</text>
                  </g>
                ))}
                {NODES.slice(0, 4).map((n) => (
                  <line key={`s-${n.label}`} className="s-wire__dash" x1={n.cx} y1={n.cy} x2="400" y2="415" opacity="0.5" />
                ))}
              </svg>
            )}

            <div className={`s-scan ${running ? "is-on" : ""}`} aria-hidden="true" />

            <div className="s-stage__meta">
              <span>view mode / {tab}</span>
              <span>
                {running ? `scanning · ${lit}/${SCOUT_STEPS.length}` : `x 400 · y 265 · nodes ${NODES.length}`}
              </span>
            </div>
          </section>

          {/* ── rail ──────────────────────────────────────── */}
          <aside className="s-rail">
            <div className="s-block">
              <div className="s-block__h">architectural output</div>
              <p className="s-prose">{claim.text}</p>
              <span className={`s-v ${VERDICT_TONE[claim.verdict]}`} style={{ marginTop: 10 }}>
                {VERDICT_LABEL[claim.verdict]}
              </span>
            </div>

            <div className="s-block">
              <div className="s-block__h">memory allocation</div>
              <div className="s-rows">
                {[
                  ["sources active", `${SCOUT_SOURCES.length}`],
                  ["claims verified", `${checked} / ${SCOUT_CLAIMS.length}`],
                  ["confidence", claim.confidence.toFixed(2)],
                  ["pages archived", "11"],
                  ["entropy", "0.12"],
                ].map(([k, v]) => (
                  <div key={k} className="s-row">
                    <span>{k}</span>
                    <span className="s-row__lead" />
                    <span className="s-row__v">{v}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="s-block" style={{ flex: 1 }}>
              <div className="s-block__h">diagnostic stream</div>
              <div className="s-log">
                {(log.length ? log : ["00:00|idle · awaiting initialise"]).slice(-7).map((l, i, arr) => {
                  const [t, m] = l.split("|");
                  return (
                    <div key={l + i} className={`s-log__line ${i === arr.length - 1 ? "is-new" : ""}`}>
                      <span className="s-log__t">{t}</span>
                      <span>{m}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="s-block">
              <div className="s-block__h">verification policy</div>
              <div className="s-policy">
                <div className="s-policy__row"><span className="s-policy__k">01</span> Critical claims need 2+ independent sources.</div>
                <div className="s-policy__row"><span className="s-policy__k">02</span> Contradictions are surfaced, never averaged.</div>
                <div className="s-policy__row"><span className="s-policy__k">03</span> Unresolvable citations are stripped, not softened.</div>
              </div>
            </div>
          </aside>
        </div>

        {/* ── claim register ──────────────────────────────── */}
        <div className="s-register">
          <div className="s-register__head">
            <span>idx</span>
            <span>claim</span>
            <span>verdict</span>
            <span>confidence</span>
            <span>src</span>
          </div>
          {SCOUT_CLAIMS.map((c, i) => (
            <div
              key={c.id}
              className={`s-register__row ${active === i ? "is-on" : ""}`}
              onClick={() => { setActive(i); play("tick"); }}
              onMouseEnter={() => play("hover")}
            >
              <span className="s-register__idx">{String(i + 1).padStart(2, "0")}</span>
              <span className="s-register__claim">{c.text.length > 128 ? c.text.slice(0, 128) + "…" : c.text}</span>
              <span><span className={`s-v ${VERDICT_TONE[c.verdict]}`}>{VERDICT_LABEL[c.verdict]}</span></span>
              <span className="s-conf">
                <span className="s-conf__ticks">
                  {Array.from({ length: 10 }).map((_, k) => (
                    <i key={k} className={k < Math.round(c.confidence * 10) ? "on" : ""} />
                  ))}
                </span>
                <span style={{ fontSize: 9, color: "var(--s-faint)" }}>{c.confidence.toFixed(2)}</span>
              </span>
              <span className="s-register__src">{c.sources.map((s) => `[${s}]`).join(" ")}</span>
            </div>
          ))}
        </div>

        {/* ── status ──────────────────────────────────────── */}
        <footer className="s-status">
          <div className="s-status__l">
            <OrbStatus
              state={running ? "searching" : "working"}
              text={running ? "retrieving" : "engine idle"}
              size={20}
              ink="#8ff0ff"
            />
            <span>sys_up 99.9%</span>
            <span>latency 12ms</span>
            <span>mode {tab}</span>
          </div>

          <div className="s-cmd">
            <span className="s-cmd__caret">›</span>
            <input
              value={cmd}
              onChange={(e) => { setCmd(e.target.value); if (e.target.value.length % 2 === 0) play("type"); }}
              onKeyDown={(e) => { if (e.key === "Enter") submitCmd(); }}
              placeholder="state a claim to verify…"
              aria-label="Verify a claim"
            />
            <Crosshair size={11} style={{ color: "var(--s-faint)" }} />
          </div>

          <div className="s-status__r">
            <button className="s-port" onClick={() => { play("transfer"); push("a1 → Quill · context bundled", "#ffb86b"); }} onMouseEnter={() => play("hover")}>
              derive → quill <ArrowUpRight size={9} />
            </button>
            <button className="s-port" onClick={() => { play("transfer"); push("a4 → Forge · deck.spec", "#ff5b21"); }} onMouseEnter={() => play("hover")}>
              derive → forge <ArrowUpRight size={9} />
            </button>
            <button className="s-btn s-btn--fire" onClick={run} onMouseEnter={() => play("hover")}>
              {running ? <RotateCcw size={10} className="s-spin" /> : <Play size={10} />}
              {running ? "scanning" : "initialise logic"}
            </button>
          </div>
        </footer>
      </div>
      <style>{`.s-spin{animation:s-spin 1s linear infinite}@keyframes s-spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
