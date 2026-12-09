import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Mic, Square, Wand2 } from "lucide-react";
import { QUILL_METRICS, STYLE_PACKS } from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";
import { SplitText } from "../components/SplitText";
import { useReveal } from "../motion/useReveal";
import { Orb } from "../components/Orb";

const DOC = [
  "To: Dr. Nandini Rao, Course Coordinator",
  "Subject: Extension request — Market Study (BBA-3, Marketing Management)",
  "",
  "Respected Ma'am,",
  "",
  "I am writing to request a four-day extension for the quick-commerce market study, currently due 12 December. Two of the primary sources cited in the brief were revised on 6 December, which changed the Tier-2 unit-economics section I had already drafted.",
  "",
  "I have attached the revised structure and the source list, along with the two revised figures. The remaining work is the regression on basket size, which I can complete by 16 December.",
  "",
  "I would be grateful for your consideration and am happy to submit the completed sections for review earlier if that helps.",
  "",
  "Yours sincerely,",
  "Aarav Mehta",
  "BBA · Semester 3",
];

const DICTATION = [
  "The point is that the channel margin stack",
  "transfers cost rather than creating value,",
  "and the dark store has to recover rent",
  "purely from delivery orders.",
  "That means density is the only lever",
  "that actually moves the unit economics.",
];

type Tab = "write" | "diff" | "voice";

export function Quill() {
  const { play } = useSound();
  const { push } = useToasts();
  useReveal([]);
  const [tab, setTab] = useState<Tab>("write");
  const [pack, setPack] = useState("letter");
  const [recording, setRecording] = useState(false);
  const [spoken, setSpoken] = useState<string[]>([]);
  const idx = useRef(0);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (!recording) return;
    timer.current = window.setInterval(() => {
      const next = DICTATION[idx.current];
      if (!next) {
        setRecording(false);
        play("success");
        push("Dictation captured · 41 words, fillers intact", "#8a6a2f");
        return;
      }
      idx.current += 1;
      setSpoken((s) => [...s, next]);
      play("type");
    }, 620);
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [recording, play, push]);

  const active = STYLE_PACKS.find((p) => p.id === pack)!;

  return (
    <div className="q-room">
      <div className="q-wrap">
        <div className="q-meta">
          <span>Quill · the paper room · pack {String(STYLE_PACKS.findIndex((p) => p.id === pack) + 1).padStart(2, "0")}</span>
          <span className="q-meta__r">
            <span>fraunces · inter · jb mono</span>
            <span>saved 2m ago</span>
          </span>
        </div>

        <header className="q-masthead">
          <div className="q-eyebrow">the writing desk</div>
          <h1 className="q-title">
            <SplitText text="Extension" stagger={0.045} />
            <br />
            <em><SplitText text="request" stagger={0.045} delay={0.12} /></em>
          </h1>
          <p className="q-dek">
            Registers are objects here, not settings: each pack fixes a register, a sentence length,
            a hedging policy and a list of banned words. Facts carried in from Scout are locked, and a
            rewrite that moves one fails the diff.
          </p>
        </header>

        <nav className="q-tabs" aria-label="Writing views">
          {([["write", "Write"], ["diff", "Diff"], ["voice", "Voice"]] as [Tab, string][]).map(([id, label]) => (
            <button
              key={id}
              className={`q-tab ${tab === id ? "is-on" : ""}`}
              onClick={() => { setTab(id); play(id === "voice" ? "open" : "tick"); }}
              aria-pressed={tab === id}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="q-folio">
          {/* ── left page: the sheet ─────────────────────── */}
          <section className="q-col" data-rv>
            <div className="q-sec-head">
              <b>01</b>
              <span>the sheet</span>
              <span style={{ marginLeft: "auto" }}>{active.name.toLowerCase()}</span>
            </div>

            <article className="q-sheet" data-rv>
              <div className="q-seal" aria-hidden="true">❧</div>

              <div className="q-sheet__head">
                <div className="q-sheet__to">
                  to <b>Dr. Nandini Rao</b><br />
                  course <b>BBA-301 · Marketing Management</b>
                </div>
                <div className="q-sheet__to" style={{ textAlign: "right" }}>
                  pack <b>{active.name}</b><br />
                  grade <b>{active.grade}</b>
                </div>
              </div>

              {tab === "write" && (
                <div
                  className="q-doc"
                  contentEditable
                  suppressContentEditableWarning
                  spellCheck={false}
                  aria-label="Document"
                  onKeyDown={() => play("type")}
                >
                  {DOC.map((line, i) =>
                    line === "" ? <p key={i}>&nbsp;</p> : (
                      <p key={i}>
                        {line.includes("12 December") ? (
                          <>
                            {line.split("12 December")[0]}
                            <span className="lock">12 December</span>
                            {line.split("12 December")[1]}
                          </>
                        ) : line.includes("6 December") ? (
                          <>
                            {line.split("6 December")[0]}
                            <span className="lock">6 December</span>
                            {line.split("6 December")[1]}
                          </>
                        ) : line.includes("16 December") ? (
                          <>
                            {line.split("16 December")[0]}
                            <span className="lock">16 December</span>
                            {line.split("16 December")[1]}
                          </>
                        ) : (
                          line
                        )}
                      </p>
                    ),
                  )}
                </div>
              )}

              {tab === "diff" && (
                <div className="q-diff">
                  <div>
                    <div className="q-sec-head" style={{ border: 0, paddingBottom: 4 }}>before · draft</div>
                    <p>
                      I am writing to request a four-day extension for the quick-commerce market
                      study. Two of the primary sources were revised on 6 December, which{" "}
                      <span className="del">changed the section I had already drafted.</span>
                    </p>
                    <p>I would be grateful for your consideration.</p>
                  </div>
                  <div>
                    <div className="q-sec-head" style={{ border: 0, paddingBottom: 4 }}>after · formal pack</div>
                    <p>
                      I request a four-day extension for the market study.{" "}
                      <span className="add">Reason: two sources revised 6 Dec.</span> The revision
                      changed the Tier-2 unit-economics section, already drafted.
                    </p>
                    <p>
                      <span className="add">Remaining work: regression on basket size,</span> complete
                      by 16 Dec.
                    </p>
                  </div>
                </div>
              )}

              {tab === "voice" && (
                <div className="q-voice">
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                    <span className="q-sheet__to">dictation · en-in + hi-in · browser</span>
                    <button
                      className="q-btn q-btn--quiet"
                      onClick={() => {
                        if (recording) { setRecording(false); play("tick"); }
                        else { idx.current = 0; setSpoken([]); setRecording(true); play("open"); }
                      }}
                    >
                      {recording ? <Square size={10} /> : <Mic size={10} />}
                      {recording ? "stop" : "dictate"}
                    </button>
                  </div>
                  {recording && (
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10 }}>
                      <Orb state="composing" size={20} ink="#2c241b" />
                      <span style={{ fontFamily: "var(--mono)", fontSize: 8, letterSpacing: "0.2em", textTransform: "uppercase", color: "#8a7a5f" }}>
                        composing · fillers stripped after stop
                      </span>
                    </div>
                  )}
                  <div className="q-wave" aria-hidden="true">
                    {Array.from({ length: 56 }).map((_, i) => (
                      <motion.i
                        key={i}
                        animate={recording ? { height: [3, 10 + ((i * 11) % 30), 3] } : { height: 3 + ((i * 5) % 9) }}
                        transition={recording ? { duration: 0.6 + (i % 5) * 0.09, repeat: Infinity, ease: "easeInOut" } : { duration: 0.3 }}
                        style={{ opacity: recording ? 0.7 : 0.28 }}
                      />
                    ))}
                  </div>
                  <div className="q-transcript" aria-live="polite">
                    {spoken.length === 0 ? (
                      <span style={{ fontStyle: "italic", color: "var(--q-muted)" }}>
                        Raw dictation lands here with fillers intact. The cleanup pass runs after you
                        stop, not while you speak.
                      </span>
                    ) : (
                      spoken.join(" ")
                    )}
                  </div>
                  <button
                    className="q-btn"
                    style={{ marginTop: 14 }}
                    onClick={() => { play("transfer"); push("Transcript → draft · fillers stripped", "#8a6a2f"); }}
                  >
                    <Wand2 size={10} /> clean into draft
                  </button>
                </div>
              )}
            </article>

            <div style={{ display: "flex", gap: 10, marginTop: 18, flexWrap: "wrap" }}>
              <button
                className="q-btn q-btn--solid"
                onClick={() => { play("success"); push(`Rewritten in “${active.name}” · 4 sentences tightened`, "#8a6a2f"); }}
              >
                <Wand2 size={10} /> apply pack
              </button>
              <button className="q-btn q-btn--quiet" onClick={() => { setTab("diff"); play("open"); }}>
                compare
              </button>
              <span style={{ marginLeft: "auto", alignSelf: "center", fontFamily: "var(--mono)", fontSize: 9, letterSpacing: "0.16em", color: "var(--q-muted)" }}>
                189 words · 5 facts locked
              </span>
            </div>
          </section>

          {/* ── right page: marginalia ───────────────────── */}
          <aside className="q-col q-col--r">
            <div className="q-sec-head">
              <b>02</b>
              <span>registers</span>
              <span style={{ marginLeft: "auto" }}>{STYLE_PACKS.length} stored</span>
            </div>

            <div className="q-packs">
              {STYLE_PACKS.map((p, i) => (
                <button
                  key={p.id}
                  className={`q-pack ${pack === p.id ? "is-on" : ""}`}
                  onClick={() => { setPack(p.id); play("tick"); }}
                  onMouseEnter={() => play("hover")}
                  aria-pressed={pack === p.id}
                >
                  <span className="q-pack__n">{String(i + 1).padStart(2, "0")}</span>
                  <span>
                    <span className="q-pack__name">{p.name}</span>
                    <span className="q-pack__meta">{p.meta}</span>
                  </span>
                  <span className="q-pack__g">{p.grade}</span>
                </button>
              ))}
            </div>

            <div className="q-sec-head" style={{ marginTop: 30 }}>
              <b>03</b>
              <span>readability</span>
            </div>

            <div className="q-ledger">
              {QUILL_METRICS.map((m) => (
                <div key={m.k} className="q-ledger__row">
                  <span>{m.k}</span>
                  <span className="q-ledger__lead" />
                  <span className="q-ledger__v">{m.v}</span>
                </div>
              ))}
            </div>

            <div className="q-sec-head" style={{ marginTop: 30 }}>
              <b>04</b>
              <span>locked by scout</span>
            </div>

            <div className="q-ledger">
              {[
                ["sources revised", "6 Dec 2026"],
                ["assignment due", "12 Dec"],
                ["extension", "4 days"],
                ["new completion", "16 Dec"],
                ["course", "BBA-301"],
              ].map(([k, v]) => (
                <div key={k} className="q-ledger__row">
                  <span>{k}</span>
                  <span className="q-ledger__lead" />
                  <span className="q-ledger__v" style={{ fontSize: 13 }}>{v}</span>
                </div>
              ))}
            </div>

            <p className="q-note">
              “A rewrite may rephrase around a locked fact but never change a date, a name or a
              figure. The diff check returns the offending sentence marked.”
            </p>
          </aside>
        </div>

        <footer className="q-foot">
          <span>quill · paper room · single user</span>
          <div className="q-foot__ports">
            {[
              ["forge", "#ff5b21"],
              ["scout", "#8ff0ff"],
              ["kronos", "#b79cff"],
            ].map(([name, c]) => (
              <button
                key={name}
                className="q-btn q-btn--quiet"
                onClick={() => { play("transfer"); push(`draft → ${name} · context bundled`, c); }}
                onMouseEnter={() => play("hover")}
              >
                send to {name} <ArrowUpRight size={9} />
              </button>
            ))}
          </div>
        </footer>
      </div>
    </div>
  );
}
