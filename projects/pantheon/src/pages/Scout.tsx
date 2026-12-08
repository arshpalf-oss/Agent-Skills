import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Archive,
  ArrowUpRight,
  BadgeCheck,
  CircleSlash,
  GitBranch,
  Play,
  RefreshCw,
  Scale,
  Search,
} from "lucide-react";
import { Chip, Divider, Meter, Micro, Panel } from "../components/Bits";
import { Orb, OrbStatus } from "../components/Orb";
import { TransferBar } from "../components/TransferBar";
import {
  DEBATE,
  SCOUT_CLAIMS,
  SCOUT_QUESTION,
  SCOUT_SOURCES,
  SCOUT_STEPS,
  type Claim,
} from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";

const VERDICT: Record<Claim["verdict"], { label: string; tone: "ok" | "warn" | "bad" | "accent"; icon: typeof BadgeCheck }> = {
  supported: { label: "supported", tone: "ok", icon: BadgeCheck },
  disputed: { label: "disputed", tone: "warn", icon: Scale },
  weak: { label: "weakly supported", tone: "warn", icon: Scale },
  unsupported: { label: "unsupported", tone: "bad", icon: CircleSlash },
};

function highlight(text: string, emphasis?: string) {
  if (!emphasis || !text.includes(emphasis)) return text;
  const [a, b] = text.split(emphasis);
  return (
    <>
      {a}
      <mark>{emphasis}</mark>
      {b}
    </>
  );
}

type Tab = "answer" | "check" | "debate";

export function Scout() {
  const { play } = useSound();
  const { push } = useToasts();
  const [tab, setTab] = useState<Tab>("answer");
  const [step, setStep] = useState(SCOUT_STEPS.length);
  const [running, setRunning] = useState(false);
  const [claimInput, setClaimInput] = useState(
    "Contribution margin per order in Tier-2 is ₹18–24 before delivery cost.",
  );
  const [checked, setChecked] = useState(true);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  const run = () => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    setRunning(true);
    setStep(0);
    play("whoosh");
    SCOUT_STEPS.forEach((_, i) => {
      const id = window.setTimeout(() => {
        setStep(i + 1);
        play("tick");
        if (i === SCOUT_STEPS.length - 1) {
          setRunning(false);
          play("success");
          push("Scout run complete · 17 claims kept, 3 weakened", "#7fe3ff");
        }
      }, 420 * (i + 1));
      timers.current.push(id);
    });
  };

  const verified = SCOUT_CLAIMS.filter((c) => c.verdict === "supported").length;
  const disputed = SCOUT_CLAIMS.filter((c) => c.verdict === "disputed" || c.verdict === "weak").length;

  return (
    <div className="page" data-tool="scout">
      <div className="page-head">
        <div className="page-head__l">
          <div className="kicker">
            <span className="kicker__dot" />
            Scout · research · verification · debate
          </div>
          <h1 className="page-title">
            Answers with <em>receipts</em>, not confidence.
          </h1>
          <p className="page-sub">
            Every claim is assembled from pages Scout actually fetched and archived, then checked
            against a second source before it earns a verdict. Citations the model cannot resolve are
            stripped, not softened.
          </p>
        </div>
        <div className="row gap-8">
          <Chip tone="accent" accent="#7fe3ff">
            <span className="dot" style={{ color: "#7fe3ff" }} /> corpus warm
          </Chip>
          <button className="btn btn--rim" style={{ ["--accent" as string]: "#7fe3ff" }} onClick={run}>
            {running ? <RefreshCw size={13} className="spin" /> : <Play size={13} />}
            {running ? "Running" : "Re-run"}
          </button>
        </div>
      </div>

      {/* query bar */}
      <Panel className="corners" style={{ marginBottom: 18 }}>
        <div className="row gap-10 wrap">
          <span className="grow row gap-10" style={{ minWidth: 280 }}>
            <Search size={15} style={{ color: "var(--ink-ghost)", flex: "none" }} />
            <input
              className="input"
              defaultValue={SCOUT_QUESTION}
              aria-label="Research question"
              style={{ border: "1px solid transparent", background: "transparent", paddingLeft: 0, fontSize: 13.5 }}
              onFocus={() => play("hover")}
            />
          </span>
          <div className="row gap-6">
            <Chip>5 sub-queries</Chip>
            <Chip>14 pages</Chip>
            <Chip>deep mode</Chip>
            <button
              className="btn btn--accent"
              onClick={run}
              style={{ ["--accent" as string]: "#7fe3ff" }}
            >
              <Play size={13} /> Run
            </button>
          </div>
        </div>

        <div className="row gap-10" style={{ marginTop: 12, flexWrap: "wrap" }}>
          <OrbStatus
            state={running ? "searching" : "solving"}
            text={running ? `step ${step}/${SCOUT_STEPS.length} · searching` : `${verified} supported · ${disputed} contested · 0 unresolved`}
          />
          <span className="micro right" style={{ color: "var(--ink-ghost)" }}>
            next: verification, not persuasion
          </span>
        </div>
      </Panel>

      <div className="seg" style={{ marginBottom: 16 }} role="tablist" aria-label="Scout views">
        {(
          [
            ["answer", "Answer"],
            ["check", "Fact-check"],
            ["debate", "Debate builder"],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            className={`seg__btn ${tab === id ? "is-on" : ""}`}
            onClick={() => {
              setTab(id);
              play("tick");
            }}
            role="tab"
            aria-selected={tab === id}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "answer" && (
        <div className="scout-grid">
          <div className="col gap-18" style={{ gap: 18 }}>
            <Panel
              head="Run trace"
              right={
                <span className="row gap-8">
                  <Micro>17.6s · 3 models</Micro>
                  <Chip tone="ok">deterministic spine</Chip>
                </span>
              }
            >
              <div className="trace">
                {SCOUT_STEPS.map((s, i) => {
                  const state = i < step ? "is-done" : i === step && running ? "is-live" : "";
                  return (
                    <div key={s.label} className={`trace-step ${state}`}>
                      <span className="trace-step__node">
                        {i < step ? "✓" : i === step && running ? "•" : i + 1}
                      </span>
                      <span style={{ minWidth: 0 }} className="truncate">
                        {s.label}
                      </span>
                      <span className="trace-step__time">{i < step ? s.t : "—"}</span>
                    </div>
                  );
                })}
              </div>
            </Panel>

            <Panel
              head="Synthesised answer"
              right={<Chip tone="accent" accent="#7fe3ff">5 claims</Chip>}
            >
              <div style={{ fontSize: 13.5, lineHeight: 1.72, color: "var(--ink-2)" }}>
                The model is <b style={{ color: "var(--ink)" }}>not yet proven profitable in Tier-2</b> —
                and the honest version of the claim is narrower than the headlines. Density, not
                discounting, decides the outcome: operators describe break-even near 1,100–1,300
                orders per store per day, while Tier-2 baskets sit 18% below metro and delivery cost
                currently exceeds contribution per order.
              </div>
              <Divider label="claims · each one auditable" />
              <div>
                {SCOUT_CLAIMS.map((c, i) => {
                  const v = VERDICT[c.verdict];
                  const Icon = v.icon;
                  return (
                    <motion.div
                      key={c.id}
                      className="claim"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.05 * i, duration: 0.35 }}
                    >
                      <div className="claim__head">
                        <span className="claim__idx">{String(i + 1).padStart(2, "0")}</span>
                        <span className="claim__text">{highlight(c.text, c.emphasis)}</span>
                      </div>
                      <div className="claim__meta">
                        <Chip tone={v.tone}>
                          <Icon size={10} /> {v.label}
                        </Chip>
                        <span className="row gap-6" style={{ width: 84 }}>
                          <Meter value={c.confidence} tone={c.confidence > 0.7 ? "ok" : c.confidence > 0.5 ? "warn" : "bad"} />
                          <span className="num" style={{ fontSize: 9.5, color: "var(--ink-faint)" }}>
                            {c.confidence.toFixed(2)}
                          </span>
                        </span>
                        {c.sources.map((s) => (
                          <button
                            key={s}
                            className="claim__src"
                            onClick={() => {
                              play("tick");
                              push(`Source ${s} · ${SCOUT_SOURCES.find((x) => x.id === s)?.dom}`, "#7fe3ff");
                            }}
                          >
                            [{s}]
                          </button>
                        ))}
                        <span className="micro" style={{ marginLeft: "auto", color: "var(--ink-ghost)" }}>
                          {c.sources.length} src · archived
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              <div style={{ marginTop: 14 }}>
                <TransferBar
                  context="a1 · research answer"
                  targets={["quill", "forge", "study"]}
                  label="Derive"
                />
              </div>
            </Panel>
          </div>

          <div className="col gap-18" style={{ gap: 18 }}>
            <Panel
              flush
              head="Archived sources"
              right={<Chip tone="ok"><Archive size={9} /> 11 snapshots</Chip>}
            >
              <div>
                {SCOUT_SOURCES.map((s) => (
                  <div key={s.id} className="source-card">
                    <div className="row between">
                      <span className="source-card__dom">
                        [{s.id}] {s.dom}
                      </span>
                      <span className="num" style={{ fontSize: 9, color: s.score > 0.8 ? "var(--ok)" : "var(--warn)" }}>
                        {s.score.toFixed(2)}
                      </span>
                    </div>
                    <div className="source-card__title">{s.title}</div>
                    <div className="source-card__quote">“{s.quote}”</div>
                    <div className="row between" style={{ marginTop: 7 }}>
                      <span className="micro" style={{ fontSize: 8, color: "var(--ink-ghost)" }}>
                        fetched {s.fetched}
                      </span>
                      <button
                        className="micro row gap-4"
                        style={{ color: "var(--brass)", fontSize: 8 }}
                        onClick={() => {
                          play("tick");
                          push(`Opened snapshot · ${s.dom}`, "#d8b878");
                        }}
                      >
                        snapshot <ArrowUpRight size={9} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel head="Verification policy">
              <div className="col gap-10" style={{ fontSize: 11.5, color: "var(--ink-dim)", lineHeight: 1.55 }}>
                <div className="row gap-8">
                  <GitBranch size={13} style={{ color: "#7fe3ff", flex: "none" }} />
                  Critical claims need 2+ independent sources.
                </div>
                <div className="row gap-8">
                  <Scale size={13} style={{ color: "#ffcf6b", flex: "none" }} />
                  Contradictions are surfaced, never averaged.
                </div>
                <div className="row gap-8">
                  <CircleSlash size={13} style={{ color: "#ff8b7a", flex: "none" }} />
                  Unresolvable citations are stripped and downgraded.
                </div>
                <div className="row gap-8">
                  <Archive size={13} style={{ color: "#8ce99a", flex: "none" }} />
                  Raw text + hash kept, so a claim can be re-checked in March.
                </div>
              </div>
            </Panel>
          </div>
        </div>
      )}

      {tab === "check" && (
        <div className="scout-grid">
          <Panel head="Verify a single claim" right={<Chip>entailment pass</Chip>}>
            <div className="field">
              <label className="field__label" htmlFor="claim-input">
                Claim under test
              </label>
              <textarea
                id="claim-input"
                className="textarea"
                value={claimInput}
                onChange={(e) => setClaimInput(e.target.value)}
                onKeyDown={() => play("type")}
                placeholder="Paste any fact, quote, statistic or claim…"
              />
            </div>
            <div className="row gap-8" style={{ marginTop: 12 }}>
              <button
                className="btn btn--accent"
                style={{ ["--accent" as string]: "#7fe3ff" }}
                onClick={() => {
                  setChecked(false);
                  play("whoosh");
                  window.setTimeout(() => {
                    setChecked(true);
                    play("success");
                    push("Verified · 2 sources, 1 caveat", "#8ce99a");
                  }, 1100);
                }}
              >
                {checked ? <RefreshCw size={13} /> : <Orb state="searching" size={20} />}
                {checked ? "Re-verify" : "Checking…"}
              </button>
              <button className="btn btn--ghost" onClick={() => play("tick")}>
                Add to debate
              </button>
              <span className="micro right" style={{ color: "var(--ink-ghost)" }}>
                2 sources found · 1 partial match
              </span>
            </div>

            <Divider label="verdict" />
            <motion.div
              animate={{ opacity: checked ? 1 : 0.35, filter: checked ? "blur(0px)" : "blur(3px)" }}
              transition={{ duration: 0.3 }}
            >
              <div className="row gap-8 wrap" style={{ marginBottom: 10 }}>
                <Chip tone="ok"><BadgeCheck size={10} /> supported</Chip>
                <Chip>confidence 0.79</Chip>
                <Chip tone="warn">1 caveat</Chip>
              </div>
              <p style={{ fontSize: 13, color: "var(--ink-2)", lineHeight: 1.7 }}>
                Two independent sources report contribution per order in this band. The caveat: one
                figure is company-level, not Tier-2-specific, so the claim holds as an industry range
                rather than a city-level fact.
              </p>
              <div className="col gap-10" style={{ marginTop: 14 }}>
                {SCOUT_SOURCES.slice(1, 3).map((s) => (
                  <div key={s.id} className="source-card" style={{ border: "1px solid var(--line)", borderRadius: 10 }}>
                    <div className="source-card__dom">
                      [{s.id}] {s.dom} · {s.score.toFixed(2)}
                    </div>
                    <div className="source-card__title">{s.title}</div>
                    <div className="source-card__quote">“{s.quote}”</div>
                  </div>
                ))}
              </div>
            </motion.div>
          </Panel>

          <div className="col gap-18" style={{ gap: 18 }}>
            <Panel head="Check history">
              {[
                ["ISM manufacturing PMI, Nov", "supported", "0.91"],
                ["“70% of kirana stores closed in 2 years”", "unsupported", "0.12"],
                ["Tier-2 AOV 18% below metro", "supported", "0.85"],
                ["Dark-store payback under 6 months", "disputed", "0.41"],
              ].map(([t, v, c]) => (
                <div key={t} className="task-row">
                  <span
                    className="dot"
                    style={{ color: v === "supported" ? "var(--ok)" : v === "unsupported" ? "var(--bad)" : "var(--warn)" }}
                  />
                  <span className="task-title" style={{ fontSize: 12 }}>{t}</span>
                  <span className="num" style={{ fontSize: 9.5, color: "var(--ink-faint)" }}>{c}</span>
                </div>
              ))}
            </Panel>
            <Panel head="Re-check queue">
              <p style={{ fontSize: 11.5, color: "var(--ink-dim)", lineHeight: 1.6 }}>
                Claims older than 60 days are re-fetched automatically before an exam or a debate.
                Three claims in <b style={{ color: "var(--ink-2)" }}>a1</b> are due in 12 days.
              </p>
            </Panel>
          </div>
        </div>
      )}

      {tab === "debate" && (
        <div className="col gap-18" style={{ gap: 18 }}>
          <Panel
            head="Motion"
            right={<Chip tone="accent" accent="#7fe3ff">prepared from a1 + a4</Chip>}
          >
            <div className="row gap-10 between wrap">
              <div className="serif" style={{ fontSize: 21, letterSpacing: "-0.01em", maxWidth: "60ch" }}>
                “{DEBATE.motion}”
              </div>
              <div className="row gap-6">
                <Chip>8 points</Chip>
                <Chip>4 rebuttals</Chip>
                <Chip tone="ok">sourced</Chip>
              </div>
            </div>
          </Panel>

          <div className="debate-grid">
            <div className="debate-col debate-col--for">
              <div className="debate-col__head" style={{ color: "var(--ok)" }}>
                For · 4 points
              </div>
              {DEBATE.forPoints.map((p) => (
                <div key={p.p} className="debate-point">
                  <span className="num" style={{ fontSize: 9, color: "var(--ok)" }}>
                    ✓
                  </span>
                  <span>
                    {p.p}{" "}
                    <button className="claim__src" onClick={() => play("tick")}>
                      [{p.src}]
                    </button>
                  </span>
                </div>
              ))}
            </div>
            <div className="debate-col debate-col--against">
              <div className="debate-col__head" style={{ color: "var(--bad)" }}>
                Against · 4 points
              </div>
              {DEBATE.againstPoints.map((p) => (
                <div key={p.p} className="debate-point">
                  <span className="num" style={{ fontSize: 9, color: "var(--bad)" }}>
                    ✕
                  </span>
                  <span>
                    {p.p}{" "}
                    <button className="claim__src" onClick={() => play("tick")}>
                      [{p.src}]
                    </button>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <Panel head="Pre-empted rebuttals" right={<Micro>steel-manned from the opposing brief</Micro>}>
            <div className="col gap-10">
              {DEBATE.rebuttals.map((r) => (
                <div key={r.p} className="row gap-10" style={{ fontSize: 12.5, color: "var(--ink-2)" }}>
                  <span className="micro" style={{ color: "var(--warn)", fontSize: 9 }}>
                    ↳
                  </span>
                  {r.p}
                  <button className="claim__src right" onClick={() => play("tick")}>
                    [{r.src}]
                  </button>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 16 }}>
              <TransferBar
                context="a4 · debate brief"
                targets={["quill", "forge"]}
                label="Send brief to"
              />
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}
