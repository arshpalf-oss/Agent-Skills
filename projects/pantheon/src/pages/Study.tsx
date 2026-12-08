import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Camera, Mic, Plus, RefreshCw, Square, X } from "lucide-react";
import { CARDS, COURSES, GROUNDING, LECTURE, NOTE_LINES } from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";
import { Orb } from "../components/Orb";

export function Study() {
  const { play } = useSound();
  const { push } = useToasts();
  const [course, setCourse] = useState("BBA-301");
  const [keywords, setKeywords] = useState(LECTURE.keywords);
  const [draft, setDraft] = useState("");
  const [recording, setRecording] = useState(false);
  const [secs, setSecs] = useState(84);
  const [lines, setLines] = useState(NOTE_LINES.length);
  const [building, setBuilding] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => setSecs((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  const active = COURSES.find((c) => c.code === course)!;

  const stamp = () => {
    if (!draft.trim()) { play("error"); return; }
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
    setLines(0);
    play("whoosh");
    NOTE_LINES.forEach((_, i) => {
      const id = window.setTimeout(() => {
        setLines(i + 1);
        play("type");
        if (i === NOTE_LINES.length - 1) {
          setBuilding(false);
          play("success");
          push("Record rebuilt · 6 anchored lines, 2 inferences marked", "#4f6b3a");
        }
      }, 240 * (i + 1));
      timers.current.push(id);
    });
  };

  const anchored = NOTE_LINES.filter((l) => l.kind !== "inf").length;

  return (
    <div className="st-room">
      <div className="st-wrap">
        {/* ── masthead ───────────────────────────────────── */}
        <header className="st-mast">
          <div className="st-mast__l">
            <span className="st-mast__star">✳</span>
            <span>Study Desk</span>
          </div>
          <div className="st-mast__r">
            bba field studies · {active.code} · lecture 14
          </div>
        </header>

        {/* ── hero ───────────────────────────────────────── */}
        <section className="st-hero">
          <div>
            <div className="st-eyebrow">the field guide</div>
            <h1 className="st-title">
              Read the
              <br />
              <em>lecture.</em>
            </h1>
            <p className="st-dek">
              You stamp keywords while the room talks. The desk pins each one to the recall memo and
              the photographed board, then writes the record — <b>6 lines anchored</b>,{" "}
              <b>2 marked as inference</b>. Nothing is dressed up as the lecturer's own words.
            </p>

            <div className="st-courses">
              {COURSES.map((c) => (
                <button
                  key={c.code}
                  className={`st-course ${course === c.code ? "is-on" : ""}`}
                  onClick={() => { setCourse(c.code); play("tick"); }}
                  onMouseEnter={() => play("hover")}
                  aria-pressed={course === c.code}
                >
                  <span className="st-course__dot" />
                  {c.code}
                  <span className="st-course__pct">{Math.round(c.grounding * 100)}%</span>
                </button>
              ))}
            </div>
          </div>

          {/* specimen plate = the capture */}
          <figure className="st-plate" style={{ margin: 0 }}>
            <div className="st-plate__top">
              <span>fig. 01 — the capture</span>
              <span>{LECTURE.room} · 09:00</span>
            </div>

            <div className="st-ticker">
              <input
                value={draft}
                onChange={(e) => { setDraft(e.target.value); if (e.target.value.length % 2 === 0) play("type"); }}
                onKeyDown={(e) => { if (e.key === "Enter") stamp(); }}
                placeholder="stamp a keyword — “channel conflict”"
                aria-label="Keyword"
              />
              <button onClick={stamp} aria-label="Stamp keyword">stamp</button>
            </div>

            <div className="st-keywords">
              {keywords.map((k, i) => (
                <motion.span
                  key={`${k.text}-${i}`}
                  className="st-keyword"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16 }}
                >
                  <span className="st-keyword__t">{k.t}</span>
                  {k.text}
                  <button
                    aria-label={`Remove ${k.text}`}
                    onClick={() => { setKeywords((p) => p.filter((_, j) => j !== i)); play("click"); }}
                  >
                    <X size={9} />
                  </button>
                </motion.span>
              ))}
            </div>

            <div className="st-capture-foot">
              <button className="st-mini" onClick={() => { play("tick"); push("board photo added · OCR 412 chars", "#4f6b3a"); }}>
                <Camera size={10} /> photo · 3
              </button>
              <button
                className={`st-mini ${recording ? "is-live" : ""}`}
                onClick={() => {
                  if (!recording) { setRecording(true); play("open"); push("recall memo · speak for 90 seconds", "#4f6b3a"); }
                  else { setRecording(false); play("success"); push("memo saved · 1:24 · 6 topics detected", "#4f6b3a"); }
                }}
              >
                {recording ? <Square size={9} /> : <Mic size={10} />}
                {recording ? `rec ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}` : "memo 1:24"}
              </button>

              <div className="st-wave" style={{ width: 110 }} aria-hidden="true">
                {Array.from({ length: 26 }).map((_, i) => (
                  <motion.i
                    key={i}
                    animate={recording ? { height: [3, 8 + ((i * 7) % 16), 3] } : { height: 3 + ((i * 5) % 12) }}
                    transition={recording ? { duration: 0.7 + (i % 4) * 0.1, repeat: Infinity, ease: "easeInOut" } : { duration: 0.3 }}
                    style={{ opacity: recording ? 0.7 : 0.3 }}
                  />
                ))}
              </div>

              {recording && <Orb state="listening" size={20} ink="#4f6b3a" />}
            </div>

            <figcaption className="st-plate__cap">
              <span>observation journal</span>
              <span>keywords {keywords.length} · audio not recorded</span>
            </figcaption>
          </figure>
        </section>

        {/* ── grid ───────────────────────────────────────── */}
        <div className="st-grid">
          <section className="st-col st-col--l">
            <div className="st-h">
              <span>field record · <b>{LECTURE.topic}</b></span>
              <span style={{ display: "flex", gap: 10, alignItems: "center" }}>
                {anchored} anchored · 2 inference
                <button className="st-mini" onClick={rebuild} onMouseEnter={() => play("hover")}>
                  {building ? <RefreshCw size={9} className="st-spin" /> : <RefreshCw size={9} />}
                  rebuild
                </button>
              </span>
            </div>

            <div className="st-record">
              {NOTE_LINES.slice(0, lines).map((l, i) => (
                <motion.div
                  key={i}
                  className="st-line"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22 }}
                >
                  <button
                    className={`st-anchor ${l.kind === "inf" ? "is-inf" : l.kind === "page" ? "" : "is-src"}`}
                    onClick={() => { play("tick"); push(`anchor ${l.anchor} · snapshot opened`, "#4f6b3a"); }}
                    aria-label={`Anchor ${l.anchor}`}
                  >
                    {l.anchor}
                  </button>
                  <span className="st-line__t">
                    {l.bold && l.text.includes(l.bold) ? (
                      <>
                        {l.text.split(l.bold)[0]}
                        <b>{l.bold}</b>
                        {l.text.split(l.bold)[1]}
                      </>
                    ) : l.text}
                  </span>
                </motion.div>
              ))}
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 18, flexWrap: "wrap" }}>
              {[
                ["render pdf", "#4f6b3a"],
                ["revision deck", "#4f6b3a"],
                ["make cards", "#4f6b3a"],
              ].map(([label, c]) => (
                <button
                  key={label}
                  className="st-port"
                  onClick={() => { play("transfer"); push(`${label} · queued in forge`, c); }}
                  onMouseEnter={() => play("hover")}
                >
                  {label} <ArrowUpRight size={9} style={{ display: "inline", verticalAlign: "-1px" }} />
                </button>
              ))}
              <span className="st-h" style={{ border: 0, padding: 0, margin: 0, marginLeft: "auto", fontSize: 8 }}>
                exam sheet · 18 q · 70 marks
              </span>
            </div>
          </section>

          <aside className="st-col st-col--r">
            <div className="st-h">
              <span>grounding</span>
              <span>{Math.round(active.grounding * 100)}% citable</span>
            </div>

            <div className="st-check">
              {[
                ["syllabus", GROUNDING.syllabus, "mapped"],
                ["readings", GROUNDING.readings.have >= GROUNDING.readings.total, `${GROUNDING.readings.have} of ${GROUNDING.readings.total}`],
                ["slides", false, `${GROUNDING.slides} decks`],
                ["recall memo", GROUNDING.recallMemo, "1:24"],
                ["board photos", false, `${GROUNDING.photos} of 4`],
                ["lecture audio", false, "not recorded"],
              ].map(([k, on, meta]) => (
                <div key={k as string} className="st-check__row">
                  <span className={`st-check__mark ${on ? "is-on" : ""}`}>{on ? "✓" : ""}</span>
                  <span className="st-check__k">{k as string}</span>
                  <span className="st-check__v">{meta as string}</span>
                </div>
              ))}
            </div>

            <p style={{ fontSize: 11.5, lineHeight: 1.6, color: "var(--st-faint)", marginTop: 14, fontWeight: 300 }}>
              Feed the desk across the term and the same record gets <b style={{ color: "var(--st-mid)", fontWeight: 500 }}>more</b>{" "}
              trustworthy: a new reading upgrades an inference line into a citation.
            </p>

            <div className="st-h" style={{ marginTop: 30 }}>
              <span>specimen card</span>
              <span>38 due</span>
            </div>

            <button
              className="st-card"
              onClick={() => { setFlipped((f) => !f); play("click"); }}
              aria-label="Flip specimen card"
            >
              <span className="st-card__cap">
                <span>{flipped ? "answer" : "prompt"}</span>
                <span>fsrs 3.4d</span>
              </span>
              <span className="st-card__q">{CARDS[0].front}</span>
              {flipped && <span className="st-card__a">{CARDS[0].back}</span>}
            </button>

            <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
              {["again", "hard", "good", "easy"].map((g, i) => (
                <button
                  key={g}
                  className="st-course"
                  style={{ flex: 1, justifyContent: "center", padding: "5px 0", fontSize: 8 }}
                  onClick={() => { play(i === 0 ? "error" : "tick"); push(`rated ${g} · due in ${[1, 2, 4, 9][i]}d`, "#4f6b3a"); }}
                >
                  {g}
                </button>
              ))}
            </div>

            <div className="st-h" style={{ marginTop: 30 }}>
              <span>next deadline</span>
              <span>reminders t−7 · t−3 · t−1</span>
            </div>

            <div className="st-deadline">
              <div>
                <div className="st-deadline__t">Assignment · market study</div>
                <div style={{ fontFamily: "var(--mono)", fontSize: 8, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--st-faint)", marginTop: 6 }}>
                  12 dec · bba-301 · rubric 5 / 9
                </div>
              </div>
              <span className="st-deadline__n">T–4</span>
            </div>
            <div className="st-meter"><i style={{ width: "55%" }} /></div>
          </aside>
        </div>

        <footer className="st-foot">
          <span>observation journal · {LECTURE.date} · {active.name}</span>
          <span style={{ display: "flex", gap: 7 }}>
            {[
              ["kronos", "#b79cff"],
              ["quill", "#8a6a2f"],
              ["forge", "#ff5b21"],
            ].map(([n, c]) => (
              <button
                key={n}
                className="st-port"
                onClick={() => { play("transfer"); push(`record → ${n} · context bundled`, c); }}
                onMouseEnter={() => play("hover")}
              >
                {n}
              </button>
            ))}
          </span>
        </footer>
      </div>
      <style>{`.st-spin{animation:st-spin 1s linear infinite}@keyframes st-spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
