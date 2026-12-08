import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Columns2, FileText, Lock, Mic, Square, Wand2 } from "lucide-react";
import { Chip, Meter, Micro, Panel } from "../components/Bits";
import { Orb, OrbStatus } from "../components/Orb";
import { TransferBar } from "../components/TransferBar";
import { QUILL_DOC, QUILL_METRICS, STYLE_PACKS } from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";

const DICTATION = [
  "So the point is", "that the channel margin", "stack transfers cost", "rather than creating value,", "and the dark store", "has to recover rent", "purely from delivery orders.", "That means density", "is the only lever", "that actually moves", "the unit economics.",
];

type Tab = "write" | "diff" | "voice";

export function Quill() {
  const { play } = useSound();
  const { push } = useToasts();
  const [pack, setPack] = useState("letter");
  const [tab, setTab] = useState<Tab>("write");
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
        push("Dictation captured · 41 words", "#ffb86b");
        return;
      }
      idx.current += 1;
      setSpoken((s) => [...s, next]);
      play("type");
    }, 520);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [recording, play, push]);

  const activePack = STYLE_PACKS.find((p) => p.id === pack)!;

  return (
    <div className="page" data-tool="quill">
      <div className="page-head">
        <div className="page-head__l">
          <div className="kicker">
            <span className="kicker__dot" />
            Quill · writing desk · pack "{activePack.name}"
          </div>
          <h1 className="page-title">
            The model is 10%. <em>Format</em> is the other 90.
          </h1>
          <p className="page-sub">
            Registers are stored as packs — register, sentence length, hedging policy, banned words and
            exemplars — not freetext prompts. Facts carried in from Scout are locked: a rewrite may
            rephrase around them but never change a date, a name or a figure.
          </p>
        </div>
        <div className="row gap-8">
          <Chip tone="accent" accent="#ffb86b">
            <Lock size={9} /> 5 fact locks
          </Chip>
          <Chip>grade {activePack.grade}</Chip>
        </div>
      </div>

      <div className="quill-grid">
        <div className="col gap-18" style={{ gap: 18 }}>
          <Panel
            head={
              <span className="row gap-10">
                <FileText size={12} style={{ color: "#ffb86b" }} />
                extension-request.md
                <span className="micro" style={{ color: "var(--ink-ghost)" }}>
                  saved · 2m ago
                </span>
              </span>
            }
            right={
              <div className="seg" role="tablist" aria-label="Writing views">
                {(
                  [
                    ["write", "Write"],
                    ["diff", "Diff"],
                    ["voice", "Voice"],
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
            }
            flush
          >
            {tab === "write" && (
              <>
                <div
                  className="editor"
                  contentEditable
                  suppressContentEditableWarning
                  spellCheck={false}
                  onKeyDown={() => play("type")}
                  aria-label="Document editor"
                >
                  {QUILL_DOC.split("\n").map((line, i) => (
                    <div key={i} style={{ minHeight: line ? undefined : 12 }}>
                      {line}
                    </div>
                  ))}
                </div>
                <div
                  className="row between"
                  style={{ padding: "10px 18px", borderTop: "1px solid var(--line)" }}
                >
                  <span className="row gap-10">
                    <Micro>189 words · 1,240 chars</Micro>
                    <Chip tone="accent" accent="#ffb86b">{activePack.name}</Chip>
                  </span>
                  <span className="row gap-6">
                    <button
                      className="btn btn--sm"
                      onClick={() => {
                        play("success");
                        push(`Rewritten in “${activePack.name}” · 4 sentences tightened`, "#ffb86b");
                      }}
                    >
                      <Wand2 size={12} /> Apply pack
                    </button>
                    <button
                      className="btn btn--sm btn--ghost"
                      onClick={() => {
                        setTab("diff");
                        play("open");
                      }}
                    >
                      <Columns2 size={12} /> Compare
                    </button>
                  </span>
                </div>
              </>
            )}

            {tab === "diff" && (
              <div style={{ padding: 18 }}>
                <div className="row gap-10" style={{ marginBottom: 12 }}>
                  <Chip tone="bad">− 3 clauses</Chip>
                  <Chip tone="ok">+ 2 phrases</Chip>
                  <Chip tone="warn">1 hedge removed</Chip>
                  <span className="micro right" style={{ color: "var(--ink-ghost)" }}>
                    meaning preserved · facts locked
                  </span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  {[
                    {
                      title: "Before · original draft",
                      tone: "var(--ink-faint)",
                      lines: [
                        ["I am writing to request", "a four-day extension", "for the quick-commerce market study."],
                        ["Two of the primary sources", "were revised on 6 December,", "which changed", "the section I had already drafted."],
                        ["I would be grateful", "for your consideration."],
                      ],
                    },
                    {
                      title: "After · formal letter pack",
                      tone: "#ffb86b",
                      lines: [
                        ["I request", "a four-day extension", "for the market study.", "Reason: two sources revised 6 Dec."],
                        ["The revision changed", "the Tier-2 unit-economics section,", "already drafted."],
                        ["Remaining work:", "regression on basket size ·", "complete by 16 Dec."],
                      ],
                    },
                  ].map((col) => (
                    <div key={col.title}>
                      <Micro>{col.title}</Micro>
                      <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 10 }}>
                        {col.lines.map((line, i) => (
                          <p
                            key={i}
                            style={{
                              fontFamily: "var(--serif)",
                              fontSize: 12.5,
                              lineHeight: 1.6,
                              color: "var(--ink-dim)",
                            }}
                          >
                            {line.map((chunk, j) => (
                              <span
                                key={j}
                                style={
                                  col.tone === "#ffb86b" && j % 2 === 0
                                    ? {
                                        background: "rgba(255,184,107,0.14)",
                                        borderBottom: "1px solid rgba(255,184,107,0.4)",
                                        padding: "0 2px",
                                      }
                                    : undefined
                                }
                              >
                                {chunk}{" "}
                              </span>
                            ))}
                          </p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "voice" && (
              <div style={{ padding: 22, minHeight: 420 }}>
                <div className="row gap-12 between wrap">
                  <OrbStatus
                    state={recording ? "listening" : "shaping"}
                    text={recording ? "dictating · en-IN + hi-IN" : "dictation idle · 2 languages armed"}
                  />
                  <button
                    className={`btn ${recording ? "btn--accent" : ""}`}
                    style={{ ["--accent" as string]: "#ffb86b" }}
                    onClick={() => {
                      if (recording) {
                        setRecording(false);
                        play("tick");
                      } else {
                        idx.current = 0;
                        setSpoken([]);
                        setRecording(true);
                        play("chime");
                      }
                    }}
                  >
                    {recording ? <Square size={12} /> : <Mic size={13} />}
                    {recording ? "Stop" : "Dictate"}
                  </button>
                </div>

                <div style={{ margin: "18px 0" }}>
                  <div className="wave-rec" style={{ height: 44 }}>
                    {Array.from({ length: 48 }).map((_, i) => (
                      <motion.i
                        key={i}
                        animate={
                          recording
                            ? { height: [4, 10 + ((i * 13) % 30), 4] }
                            : { height: 3 + ((i * 7) % 8) }
                        }
                        transition={
                          recording
                            ? { duration: 0.6 + (i % 6) * 0.09, repeat: Infinity, ease: "easeInOut" }
                            : { duration: 0.3 }
                        }
                        style={{ opacity: recording ? 0.7 : 0.2, background: "#ffb86b" }}
                      />
                    ))}
                  </div>
                </div>

                <div
                  className="editor"
                  style={{ minHeight: 190, padding: 0, background: "transparent" }}
                  aria-live="polite"
                >
                  {spoken.length === 0 ? (
                    <span style={{ color: "var(--ink-ghost)" }}>
                      Raw dictation lands here with fillers intact. Press Dictate — the cleanup pass
                      runs after you stop, not while you speak.
                    </span>
                  ) : (
                    spoken.join(" ")
                  )}
                  {recording && (
                    <motion.span
                      animate={{ opacity: [1, 0.2, 1] }}
                      transition={{ duration: 1.1, repeat: Infinity }}
                      style={{ color: "#ffb86b" }}
                    >
                      {" "}▍
                    </motion.span>
                  )}
                </div>

                <div className="row gap-6" style={{ marginTop: 14 }}>
                  <button
                    className="btn btn--sm"
                    onClick={() => {
                      play("transfer");
                      push("Transcript → Quill draft · fillers stripped", "#ffb86b");
                    }}
                  >
                    <Wand2 size={11} /> Clean up into draft
                  </button>
                  <button className="btn btn--sm btn--ghost" onClick={() => play("tick")}>
                    Keep verbatim
                  </button>
                  <span className="micro right" style={{ color: "var(--ink-ghost)" }}>
                    browser dictation · no audio stored
                  </span>
                </div>
              </div>
            )}
          </Panel>

          <TransferBar context="quill · letter" targets={["forge", "scout", "kronos"]} label="Send draft to" />
        </div>

        <div className="col gap-18" style={{ gap: 18 }}>
          <Panel head="Style packs" right={<Micro>{STYLE_PACKS.length} stored</Micro>}>
            <div className="col gap-6">
              {STYLE_PACKS.map((p) => (
                <button
                  key={p.id}
                  className={`pack ${pack === p.id ? "is-on" : ""}`}
                  onClick={() => {
                    setPack(p.id);
                    play("tick");
                  }}
                  aria-pressed={pack === p.id}
                >
                  <span className="row between">
                    <span className="pack__name">{p.name}</span>
                    <span className="num" style={{ fontSize: 9, color: "var(--ink-faint)" }}>
                      {p.grade}
                    </span>
                  </span>
                  <span className="pack__meta">{p.meta}</span>
                </button>
              ))}
            </div>
            <button
              className="btn btn--sm btn--rim"
              style={{ ["--accent" as string]: "#ffb86b", width: "100%", marginTop: 10 }}
              onClick={() => {
                play("open");
                push("New pack from an exemplar · drop a sample", "#ffb86b");
              }}
            >
              <Wand2 size={11} /> New pack from exemplar
            </button>
          </Panel>

          <Panel head="Readability" right={<Orb state="solving" size={20} />}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              {QUILL_METRICS.map((m) => (
                <div key={m.k} className="metric">
                  <span className="metric__v">{m.v}</span>
                  <Micro>{m.k}</Micro>
                  <span style={{ fontSize: 10, color: "var(--ink-ghost)" }}>{m.d}</span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 14 }}>
              <div className="row between" style={{ marginBottom: 4 }}>
                <Micro>Target band 9–11</Micro>
                <span className="num" style={{ fontSize: 10, color: "var(--ok)" }}>
                  in band
                </span>
              </div>
              <Meter value={0.62} tone="ok" />
            </div>
          </Panel>

          <Panel head="Locked facts" right={<Chip tone="accent" accent="#ffb86b">from a1</Chip>}>
            <div className="col gap-8">
              {[
                ["Sources revised", "6 Dec 2026"],
                ["Assignment due", "12 Dec"],
                ["Extension requested", "4 days"],
                ["Proposed completion", "16 Dec"],
                ["Course code", "BBA-3"],
              ].map(([k, v]) => (
                <div key={k} className="row between" style={{ fontSize: 11.5 }}>
                  <span className="row gap-6" style={{ color: "var(--ink-dim)" }}>
                    <Lock size={9} style={{ color: "var(--brass)" }} />
                    {k}
                  </span>
                  <span className="num" style={{ fontSize: 10, color: "var(--ink-2)" }}>{v}</span>
                </div>
              ))}
            </div>
            <p style={{ fontSize: 10.5, color: "var(--ink-ghost)", marginTop: 12, lineHeight: 1.5 }}>
              A rewrite that changes any locked value fails the diff check and returns with the
              offending sentence marked.
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
