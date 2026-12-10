import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Mic, Square, Wand2 } from "lucide-react";
import { QUILL_METRICS, STYLE_PACKS } from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";
import { SplitText } from "../components/SplitText";
import { useReveal } from "../motion/useReveal";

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

const HEAD = DOC.slice(0, 2);
const BODY = DOC.slice(3);

const DICTATION = [
  "The point is that the channel margin stack",
  "transfers cost rather than creating value,",
  "and the dark store has to recover rent",
  "purely from delivery orders.",
  "That means density is the only lever",
  "that actually moves the unit economics.",
];

type Tab = "write" | "diff" | "voice";

/** dates are facts, not prose — they are locked to Scout and never rewritten */
function lockify(line: string) {
  const parts = line.split(/(12 December|6 December|16 December)/g);
  return parts.map((p, i) =>
    /^(12|6|16) December$/.test(p) ? (
      <span key={i} className="q-lock">{p}</span>
    ) : (
      <span key={i}>{p}</span>
    ),
  );
}

export function Quill() {
  const { play, portal } = useSound();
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
        push("Dictation captured · 41 words, fillers intact", "#cfa96b");
        return;
      }
      idx.current += 1;
      setSpoken((s) => [...s, next]);
      play("type");
    }, 620);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [recording, play, push]);

  const active = STYLE_PACKS.find((p) => p.id === pack)!;
  const words = BODY.join(" ").split(/\s+/).filter(Boolean).length;

  return (
    <div className="q-desk">
      <header className="q-bar">
        <span className="q-bar__l">Quill · the paper room</span>
        <span className="q-bar__m">one sheet on a dark desk</span>
        <span className="q-bar__r">{active.name} · saved 2m ago</span>
      </header>

      <section className="q-head">
        <div>
          <h1 className="q-title">
            <SplitText text="Extension" stagger={0.045} />
            <br />
            <em><SplitText text="request" stagger={0.045} delay={0.1} /></em>
          </h1>
          <p className="q-dek">
            Registers are objects here, not settings. Each pack fixes a register, a sentence length, a
            hedging policy and a list of banned words. Facts carried in from Scout are locked — a
            rewrite that moves one fails the diff.
          </p>
        </div>

        <nav className="q-tabs" aria-label="Writing views">
          {([["write", "The sheet"], ["diff", "The diff"], ["voice", "Dictation"]] as [Tab, string][]).map(
            ([id, label]) => (
              <button
                key={id}
                className={`q-tab ${tab === id ? "is-on" : ""}`}
                onClick={() => { setTab(id); play("open"); }}
                onMouseEnter={() => play("hover")}
                aria-pressed={tab === id}
              >
                {label}
              </button>
            ),
          )}
        </nav>
      </section>

      <div className="q-folio">
        {/* ── the sheet ─────────────────────────────────────── */}
        <section className="q-sheetwrap" data-rv>
          <article className="q-sheet">
            <div className="q-sheet__head">
              {HEAD.map((line) => {
                const [k, ...rest] = line.split(":");
                const cut = line.indexOf(":");
                return (
                  <p key={line} className="q-sheet__h">
                    <span className="q-sheet__k">{k}</span>
                    <span className="q-sheet__v">
                      {cut > 0 ? line.slice(cut + 1).trim() : rest.join(":")}
                    </span>
                  </p>
                );
              })}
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
                {BODY.map((line, i) =>
                  line === "" ? (
                    <p key={i} className="q-gap" />
                  ) : (
                    <p key={i} className={/Yours sincerely|^Aarav|^BBA/.test(line) ? "q-sign" : undefined}>
                      {lockify(line)}
                    </p>
                  ),
                )}
              </div>
            )}

            {tab === "diff" && (
              <div className="q-diff">
                <div>
                  <p className="q-diff__k">before · draft</p>
                  <p>
                    I am writing to request a four-day extension for the quick-commerce market study.
                    Two of the primary sources were revised on 6 December, which{" "}
                    <span className="q-del">changed the section I had already drafted.</span>
                  </p>
                  <p>I would be grateful for your consideration.</p>
                </div>
                <div>
                  <p className="q-diff__k">after · formal letter</p>
                  <p>
                    I request a four-day extension for the market study.{" "}
                    <span className="q-add">Reason: two sources revised 6 Dec.</span> The revision
                    changed the Tier-2 unit-economics section, already drafted.
                  </p>
                  <p>
                    <span className="q-add">Remaining work: regression on basket size,</span> complete
                    by 16 Dec.
                  </p>
                  <p className="q-diff__note">
                    Three of five locked facts untouched. One date moved — the diff returns it marked
                    instead of quietly rewriting it.
                  </p>
                </div>
              </div>
            )}

            {tab === "voice" && (
              <div className="q-voice">
                <div className="q-voice__bar">
                  <span>dictation · en-in + hi-in · in the browser</span>
                  <button
                    className="q-btn q-btn--quiet"
                    onClick={() => {
                      if (recording) { setRecording(false); play("tick"); }
                      else { idx.current = 0; setSpoken([]); setRecording(true); play("open"); }
                    }}
                  >
                    {recording ? <Square size={11} /> : <Mic size={11} />}
                    {recording ? "stop" : "dictate"}
                  </button>
                </div>

                <div className="q-wave" aria-hidden="true">
                  {Array.from({ length: 56 }).map((_, i) => (
                    <motion.i
                      key={i}
                      initial={false}
                      animate={{ scaleY: recording ? 0.3 + ((i * 11) % 10) / 10 : 0.12 + ((i * 5) % 8) / 26 }}
                      transition={
                        recording
                          ? { duration: 0.5 + (i % 5) * 0.08, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }
                          : { duration: 0.3 }
                      }
                      style={{ opacity: recording ? 0.8 : 0.24 }}
                    />
                  ))}
                </div>

                <div className="q-transcript" aria-live="polite">
                  {spoken.length === 0 ? (
                    <span className="q-transcript__empty">
                      Raw dictation lands here with fillers intact. The cleanup pass runs after you
                      stop, not while you speak.
                    </span>
                  ) : (
                    spoken.join(" ")
                  )}
                </div>

                <button
                  className="q-btn q-btn--solid"
                  onClick={() => { play("transfer"); push("Transcript → draft · fillers stripped", "#2c241b"); }}
                >
                  <Wand2 size={11} /> clean into draft
                </button>
              </div>
            )}

            <footer className="q-sheet__foot">
              <span>{words} words · {BODY.filter((l) => /December/.test(l)).length + 2} facts locked</span>
              <span>APA · 12 pt · 1.5 line</span>
            </footer>
          </article>

          <div className="q-acts">
            <button
              className="q-btn q-btn--solid"
              onClick={() => { play("success"); push(`Rewritten as “${active.name}” · 4 sentences tightened`, "#2c241b"); }}
              onMouseEnter={() => play("hover")}
            >
              <Wand2 size={11} /> apply {active.name.toLowerCase()}
            </button>
            <button className="q-btn q-btn--quiet" onClick={() => { setTab("diff"); play("open"); }}>
              compare with the draft
            </button>
          </div>
        </section>

        {/* ── the margin: registers, figures, locks ──────────── */}
        <aside className="q-margin">
          <section data-rv>
            <header className="q-sec">
              <h2>Registers</h2>
              <span>{STYLE_PACKS.length} stored</span>
            </header>
            <ul className="q-packs">
              {STYLE_PACKS.map((p, i) => (
                <li key={p.id}>
                  <button
                    className={`q-pack ${pack === p.id ? "is-on" : ""}`}
                    onClick={() => { setPack(p.id); play("tick"); }}
                    onMouseEnter={() => play("hover")}
                    aria-pressed={pack === p.id}
                  >
                    <span className="q-pack__n">{String(i + 1).padStart(2, "0")}</span>
                    <span className="q-pack__name">{p.name}</span>
                    <span className="q-pack__meta">{p.meta}</span>
                    <span className="q-pack__g">{p.grade}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section data-rv>
            <header className="q-sec">
              <h2>Readability</h2>
              <span>this sheet</span>
            </header>
            <dl className="q-ledger">
              {QUILL_METRICS.map((m) => (
                <div key={m.k}>
                  <dt>{m.k}</dt>
                  <span className="q-dots" aria-hidden="true" />
                  <dd>{m.v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section data-rv>
            <header className="q-sec">
              <h2>Locked by Scout</h2>
              <span>cannot be rewritten</span>
            </header>
            <dl className="q-ledger">
              {[
                ["sources revised", "6 Dec 2026"],
                ["assignment due", "12 Dec"],
                ["extension", "4 days"],
                ["new completion", "16 Dec"],
                ["course", "BBA-301"],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <span className="q-dots" aria-hidden="true" />
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <p className="q-note" data-rv>
            A rewrite may rephrase around a locked fact but never change a date, a name or a figure.
            The diff check returns the offending sentence marked.
          </p>
        </aside>
      </div>

      <footer className="q-foot">
        <span>Quill · the paper room · a single sheet, kept until you close it</span>
        <span className="q-foot__ports">
          {[
            ["forge", "#ff5b21"],
            ["scout", "#8ff0ff"],
            ["kronos", "#cfa96b"],
          ].map(([name, c]) => (
            <button
              key={name}
              className="q-btn q-btn--quiet"
              onClick={() => { portal(0.7); push(`draft → ${name} · context bundled`, c); }}
              onMouseEnter={() => play("hover")}
            >
              send to {name} <ArrowUpRight size={11} />
            </button>
          ))}
        </span>
      </footer>
    </div>
  );
}
