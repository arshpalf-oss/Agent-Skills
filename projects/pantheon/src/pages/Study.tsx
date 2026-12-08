import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Camera,
  Download,
  FileText,
  Image as ImageIcon,
  Layers3,
  Mic,
  Plus,
  RefreshCw,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { Chip, Divider, Meter, Micro, Panel, Num } from "../components/Bits";
import { Orb, OrbStatus } from "../components/Orb";
import { TransferBar } from "../components/TransferBar";
import {
  CARDS,
  COURSES,
  EXAM_SHEET,
  GROUNDING,
  LECTURE,
  NOTE_LINES,
} from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";

export function Study() {
  const { play } = useSound();
  const { push } = useToasts();
  const [keywords, setKeywords] = useState(LECTURE.keywords);
  const [draft, setDraft] = useState("");
  const [recording, setRecording] = useState(false);
  const [recSecs, setRecSecs] = useState(84);
  const [noteLines, setNoteLines] = useState(NOTE_LINES.length);
  const [building, setBuilding] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [course, setCourse] = useState("BBA-301");
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => setRecSecs((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  const stamp = () => {
    if (!draft.trim()) {
      play("error");
      return;
    }
    const mins = 9 * 60 + 60 + keywords.length;
    const t = `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
    setKeywords((k) => [...k, { text: draft.trim(), t }]);
    setDraft("");
    play("tick");
  };

  const rebuild = () => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    setBuilding(true);
    setNoteLines(0);
    play("whoosh");
    NOTE_LINES.forEach((_, i) => {
      const id = window.setTimeout(() => {
        setNoteLines(i + 1);
        play("type");
        if (i === NOTE_LINES.length - 1) {
          setBuilding(false);
          play("success");
          push("Note rebuilt · 22 anchors, 2 inferences flagged", "#8ce99a");
        }
      }, 260 * (i + 1));
      timers.current.push(id);
    });
  };

  const activeCourse = COURSES.find((c) => c.code === course)!;
  const srcAnchors = NOTE_LINES.filter((l) => l.kind !== "inf").length;

  return (
    <div className="page" data-tool="study">
      <div className="page-head">
        <div className="page-head__l">
          <div className="kicker">
            <span className="kicker__dot" />
            Study Desk · {activeCourse.code} · {activeCourse.name}
          </div>
          <h1 className="page-title">
            You write <em>keywords</em>. The desk writes the logic.
          </h1>
          <p className="page-sub">
            Keywords are timestamped against the recall memo and the photographed board, so every
            line in the note is anchored to something that actually happened in the room. Anything the
            model inferred is marked as inference — never dressed up as the lecturer's words.
          </p>
        </div>
        <div className="row gap-8">
          <Chip tone="ok">
            <Mic size={10} /> memo filed
          </Chip>
          <Chip tone="warn">7 readings missing</Chip>
        </div>
      </div>

      {/* course switcher */}
      <div className="row gap-8 wrap" style={{ marginBottom: 18 }}>
        {COURSES.map((c) => {
          const on = c.code === course;
          return (
            <button
              key={c.code}
              className={`cat-pill ${on ? "is-on" : ""}`}
              style={
                on
                  ? { borderColor: `${c.color}66`, background: `${c.color}18`, color: c.color }
                  : undefined
              }
              onClick={() => {
                setCourse(c.code);
                play("tick");
              }}
            >
              <span className="dot" style={{ color: c.color }} />
              {c.code} · {c.name}
              <span>{Math.round(c.grounding * 100)}%</span>
            </button>
          );
        })}
        <span className="micro right" style={{ color: "var(--ink-ghost)" }}>
          grounding = how much of this course the desk can cite
        </span>
      </div>

      <div className="study-grid">
        <div className="col gap-18" style={{ gap: 18 }}>
          {/* capture */}
          <Panel
            head={`Lecture capture · ${LECTURE.topic}`}
            right={
              <span className="row gap-8">
                <Micro>{LECTURE.date} · {LECTURE.room}</Micro>
                {recording ? <Chip tone="bad">rec</Chip> : <Chip tone="ok">armed</Chip>}
              </span>
            }
          >
            <div className="row gap-8 between wrap">
              <OrbStatus
                state={recording ? "listening" : "composing"}
                text={recording ? `memo ${Math.floor(recSecs / 60)}:${String(recSecs % 60).padStart(2, "0")}` : "keyword ticker ready · space to stamp"}
              />
              <div className="row gap-6">
                <button
                  className="btn btn--sm"
                  onClick={() => {
                    play("tick");
                    push("Board photo added · OCR 412 chars", "#8ce99a");
                  }}
                >
                  <Camera size={12} /> Photo
                </button>
                <button
                  className={`btn btn--sm ${recording ? "btn--accent" : ""}`}
                  style={{ ["--accent" as string]: "#8ce99a" }}
                  onClick={() => {
                    if (!recording) {
                      play("chime");
                      setRecording(true);
                      push("Recall memo recording · speak for 90 seconds", "#8ce99a");
                    } else {
                      play("success");
                      setRecording(false);
                      push("Memo saved · transcribed · 6 topics detected", "#8ce99a");
                    }
                  }}
                >
                  {recording ? <Square size={11} /> : <Mic size={12} />}
                  {recording ? "Stop memo" : "90s memo"}
                </button>
              </div>
            </div>

            <div className="ticker" style={{ marginTop: 14 }}>
              <input
                className="input"
                placeholder="Type a keyword and press enter — “channel conflict”"
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (e.target.value.length % 2 === 0) play("type");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") stamp();
                }}
                aria-label="Keyword"
              />
              <button className="btn btn--accent" style={{ ["--accent" as string]: "#8ce99a" }} onClick={stamp}>
                <Plus size={14} /> Stamp
              </button>
            </div>

            <div className="keywords">
              {keywords.map((k, i) => (
                <motion.span
                  key={`${k.text}-${i}`}
                  className="keyword"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.18 }}
                >
                  <span className="keyword__t">{k.t}</span>
                  {k.text}
                  <button
                    aria-label={`Remove ${k.text}`}
                    onClick={() => {
                      setKeywords((prev) => prev.filter((_, idx) => idx !== i));
                      play("click");
                    }}
                  >
                    <X size={10} />
                  </button>
                </motion.span>
              ))}
              <span className="micro" style={{ alignSelf: "center", color: "var(--ink-ghost)" }}>
                {keywords.length} keywords · {LECTURE.keywords.length} from class
              </span>
            </div>

            <Divider />
            <div className="row gap-10 wrap">
              <div className="row gap-6">
                <Micro>photos</Micro>
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    style={{
                      width: 38,
                      height: 28,
                      borderRadius: 4,
                      border: "1px solid var(--line-2)",
                      background:
                        "repeating-linear-gradient(135deg, rgba(244,241,234,0.07) 0 1px, transparent 1px 5px)",
                      display: "grid",
                      placeItems: "center",
                      color: "var(--ink-ghost)",
                    }}
                  >
                    <ImageIcon size={11} />
                  </span>
                ))}
              </div>
              <span style={{ width: 1, height: 18, background: "var(--line)" }} />
              <div className="row gap-6">
                <Micro>memo</Micro>
                <div className="wave-rec" style={{ width: 120 }}>
                  {Array.from({ length: 22 }).map((_, i) => (
                    <motion.i
                      key={i}
                      animate={
                        recording
                          ? { height: [4, 8 + ((i * 7) % 18), 4] }
                          : { height: 4 + ((i * 5) % 16) }
                      }
                      transition={
                        recording
                          ? { duration: 0.7 + (i % 5) * 0.1, repeat: Infinity, ease: "easeInOut" }
                          : { duration: 0.3 }
                      }
                      style={{ opacity: recording ? 0.75 : 0.32 }}
                    />
                  ))}
                </div>
                <span className="num" style={{ fontSize: 9, color: "var(--ink-faint)" }}>
                  1:24
                </span>
              </div>
            </div>
          </Panel>

          {/* note */}
          <Panel
            head="Generated note · PDF-ready"
            right={
              <span className="row gap-8">
                <Chip tone="ok">
                  {srcAnchors} anchored
                </Chip>
                <Chip tone="warn">2 inferences</Chip>
                <button className="btn btn--sm btn--rim" style={{ ["--accent" as string]: "#8ce99a" }} onClick={rebuild}>
                  {building ? <Orb state="working" size={20} /> : <RefreshCw size={11} />}
                  {building ? "Building" : "Rebuild"}
                </button>
              </span>
            }
          >
            <div className="row gap-10 wrap" style={{ marginBottom: 10 }}>
              <span className="micro">legend</span>
              <span className="note-line__a is-src" style={{ width: 26 }}>S1</span>
              <span className="micro" style={{ fontSize: 8.5 }}>lecturer / slide</span>
              <span className="note-line__a" style={{ width: 26 }}>P3</span>
              <span className="micro" style={{ fontSize: 8.5 }}>textbook page</span>
              <span className="note-line__a is-inf" style={{ width: 26 }}>INF</span>
              <span className="micro" style={{ fontSize: 8.5 }}>model inference — verify</span>
              <span className="micro right" style={{ color: "var(--ink-ghost)" }}>
                click an anchor to open its snapshot
              </span>
            </div>

            <div>
              {NOTE_LINES.slice(0, noteLines).map((l, i) => (
                <motion.div
                  key={i}
                  className="note-line"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24 }}
                >
                  <button
                    className={`note-line__a ${l.kind === "inf" ? "is-inf" : l.kind === "page" ? "" : "is-src"}`}
                    onClick={() => {
                      play("tick");
                      push(`Anchor ${l.anchor} · snapshot opened`, "#8ce99a");
                    }}
                    aria-label={`Source ${l.anchor}`}
                  >
                    {l.anchor}
                  </button>
                  <span className="note-line__t">
                    {l.bold && l.text.includes(l.bold) ? (
                      <>
                        {l.text.split(l.bold)[0]}
                        <b>{l.bold}</b>
                        {l.text.split(l.bold)[1]}
                      </>
                    ) : (
                      l.text
                    )}
                  </span>
                </motion.div>
              ))}
            </div>

            <div className="row gap-8 wrap" style={{ marginTop: 14 }}>
              <button
                className="btn btn--sm"
                onClick={() => {
                  play("transfer");
                  push("note.lecture → Forge · PDF render queued", "#ff7a5c");
                }}
              >
                <FileText size={12} /> Render PDF
              </button>
              <button
                className="btn btn--sm"
                onClick={() => {
                  play("transfer");
                  push("note.lecture → Forge · revision deck", "#ff7a5c");
                }}
              >
                <Layers3 size={12} /> Revision deck
              </button>
              <button
                className="btn btn--sm"
                onClick={() => {
                  play("tick");
                  push("18 cards generated · FSRS scheduled", "#8ce99a");
                }}
              >
                <Sparkles size={12} /> Make cards
              </button>
              <button
                className="btn btn--sm btn--ghost"
                onClick={() => {
                  play("success");
                  push("Exported · note.pdf · 4 pages", "#8ce99a");
                }}
              >
                <Download size={12} /> Export
              </button>
            </div>
          </Panel>

          {/* exam sheet */}
          <Panel
            head="Exam sheet · generated from notes"
            right={<Chip tone="accent" accent="#8ce99a">{EXAM_SHEET.course.split("·")[1]}</Chip>}
          >
            <div className="row gap-16 wrap between">
              <div>
                <div className="serif" style={{ fontSize: 19, letterSpacing: "-0.01em" }}>
                  {EXAM_SHEET.scope}
                </div>
                <div className="micro" style={{ marginTop: 4 }}>
                  {EXAM_SHEET.generated}
                </div>
              </div>
              <div className="row gap-16">
                <div className="col gap-2">
                  <span className="num" style={{ fontSize: 22 }}>{EXAM_SHEET.questions}</span>
                  <Micro>questions</Micro>
                </div>
                <div className="col gap-2">
                  <span className="num" style={{ fontSize: 22 }}>{EXAM_SHEET.marks}</span>
                  <Micro>marks</Micro>
                </div>
              </div>
            </div>
            <Divider />
            <div className="row gap-8 wrap">
              {EXAM_SHEET.types.map((t) => (
                <Chip key={t.t}>
                  {t.n} × {t.t}
                </Chip>
              ))}
              <Chip tone="ok">answer key</Chip>
              <Chip tone="warn">marks scheme</Chip>
              <button
                className="btn btn--sm right"
                onClick={() => {
                  play("open");
                  push("Timed mock · 70 min started", "#8ce99a");
                }}
              >
                Start timed mock
              </button>
            </div>
          </Panel>
        </div>

        {/* rail */}
        <div className="col gap-18" style={{ gap: 18 }}>
          <Panel head="Grounding" right={<Chip tone="ok">{Math.round(activeCourse.grounding * 100)}%</Chip>}>
            <div className="grounding">
              {[
                ["Syllabus", GROUNDING.syllabus ? 1 : 0, GROUNDING.syllabus ? "✓ mapped" : "missing"],
                ["Readings", GROUNDING.readings.have / GROUNDING.readings.total, `${GROUNDING.readings.have} of ${GROUNDING.readings.total}`],
                ["Slides", GROUNDING.slides / 10, `${GROUNDING.slides} decks`],
                ["Recall memo", GROUNDING.recallMemo ? 1 : 0, "1:24"],
                ["Board photos", GROUNDING.photos / 4, `${GROUNDING.photos} of 4`],
                ["Lecture audio", 0, "not recorded"],
              ].map(([label, v, meta]) => (
                <div key={label as string}>
                  <div className="row between" style={{ marginBottom: 4 }}>
                    <span className="micro" style={{ fontSize: 8.5 }}>{label}</span>
                    <span className="micro" style={{ fontSize: 8, color: "var(--ink-ghost)" }}>{meta}</span>
                  </div>
                  <Meter value={v as number} tone={(v as number) === 0 ? "bad" : (v as number) < 0.5 ? "warn" : "ok"} />
                </div>
              ))}
            </div>
            <p style={{ fontSize: 11, color: "var(--ink-faint)", marginTop: 12, lineHeight: 1.55 }}>
              Feed the desk over the term and the same note gets <b style={{ color: "var(--ink-2)" }}>more</b>{" "}
              trustworthy: new readings upgrade inference lines to citations.
            </p>
          </Panel>

          <Panel head="Recall · due now" right={<Chip tone="warn">38 due</Chip>}>
            <button
              className="card-flip"
              onClick={() => {
                setFlipped((f) => !f);
                play("click");
              }}
              aria-label="Flip card"
            >
              <Micro>{flipped ? "answer" : "prompt"} · tap to flip</Micro>
              <div className="card-flip__a">{CARDS[0].front}</div>
              {flipped && (
                <motion.div
                  className="card-flip__b"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  {CARDS[0].back}
                </motion.div>
              )}
            </button>
            <div className="row gap-6" style={{ marginTop: 10 }}>
              {["again", "hard", "good", "easy"].map((g, i) => (
                <button
                  key={g}
                  className="btn btn--sm"
                  style={{ flex: 1, height: 26, fontSize: 9.5, ["--accent" as string]: "#8ce99a" }}
                  onClick={() => {
                    play(i === 0 ? "error" : "tick");
                    push(`Rated ${g} · next due in ${[1, 2, 4, 9][i]}d`, "#8ce99a");
                  }}
                >
                  {g}
                </button>
              ))}
            </div>
            <div className="micro" style={{ marginTop: 8, color: "var(--ink-ghost)", fontSize: 8.5 }}>
              FSRS · stability 3.4d · difficulty 5.1
            </div>
          </Panel>

          <Panel head="Next deadline">
            <div className="row between">
              <div className="col gap-2">
                <span className="serif" style={{ fontSize: 17 }}>Assignment · market study</span>
                <Micro>12 Dec · Marketing Management</Micro>
              </div>
              <span className="num" style={{ fontSize: 26, color: "var(--warn)" }}>T-4</span>
            </div>
            <div style={{ marginTop: 10 }}>
              <Meter value={0.55} tone="warn" />
              <div className="row  between" style={{ marginTop: 6 }}>
                <span className="micro" style={{ fontSize: 8 }}>rubric mapped 5 / 9</span>
                <span className="micro" style={{ fontSize: 8, color: "var(--ink-ghost)" }}>
                  reminders T-7 · T-3 · T-1
                </span>
              </div>
            </div>
            <div style={{ marginTop: 12 }}>
              <TransferBar context="note.lecture" targets={["kronos", "quill"]} label="Hand off" />
            </div>
          </Panel>

          <Panel head="Course vitals">
            <div className="col gap-10">
              {[
                ["Lectures captured", "14 of 16"],
                ["Keywords stamped", "612"],
                ["Cards in rotation", "96"],
                ["Anchors resolved", "94%"],
              ].map(([k, v], i) => (
                <div key={k} className="row between">
                  <span className="row gap-8">
                    <Num n={i + 1} />
                    <span className="micro" style={{ fontSize: 9 }}>{k}</span>
                  </span>
                  <span className="num" style={{ fontSize: 11, color: "var(--ink-2)" }}>{v}</span>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
