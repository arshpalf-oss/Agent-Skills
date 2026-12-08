import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, CornerRightDown, Command, Inbox, Play } from "lucide-react";
import { Constellation } from "../components/Constellation";
import { WORLDS, metaFor } from "../lib/worlds";
import type { World } from "../audio/SoundEngine";
import { HERO_STATS, PLAN, ARTIFACTS, INBOX } from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";
import { sound } from "../audio/SoundEngine";

/** keyword → world. the real build replaces this with a classifier over the tool registry. */
const INTENT: { world: World; kw: string[]; verb: string }[] = [
  { world: "scout", kw: ["research", "source", "verify", "fact", "claim", "market", "debate", "cite", "counter"], verb: "opens a sourcing run" },
  { world: "quill", kw: ["write", "draft", "letter", "mail", "email", "note", "rewrite", "tone", "rewrite", "essay"], verb: "sets a blank sheet" },
  { world: "forge", kw: ["deck", "slide", "pptx", "pdf", "docx", "xlsx", "render", "presentation", "sheet"], verb: "loads the press" },
  { world: "kronos", kw: ["plan", "schedule", "remind", "task", "deadline", "slot", "time", "tomorrow", "close"], verb: "opens the day plan" },
  { world: "study", kw: ["lecture", "exam", "card", "course", "assignment", "revise", "revision", "keyword", "syllabus"], verb: "pins the specimen" },
  { world: "atlas", kw: ["skill", "technique", "look", "find", "browse", "index", "catalogue"], verb: "searches the index" },
];

const routeIntent = (q: string) => {
  const t = q.toLowerCase();
  if (!t.trim()) return null;
  let best: { world: World; verb: string; hits: number } | null = null;
  for (const row of INTENT) {
    const hits = row.kw.filter((k) => t.includes(k)).length;
    if (hits && (!best || hits > best.hits)) best = { world: row.world, verb: row.verb, hits };
  }
  return best;
};

/** the little material sample that lives inside each portal tile */
function TileArt({ id }: { id: string }) {
  if (id === "scout")
    return (
      <div className="h-mini h-mini--scout" aria-hidden="true">
        <span className="h-mini__label">proof field</span>
        <span className="word">Every<br /><i>claim</i></span>
        <span className="log" />
        <span className="moss" />
        <span className="h-mini__cap">7 sources · 5 claims</span>
      </div>
    );
  if (id === "quill")
    return (
      <div className="h-mini h-mini--quill" aria-hidden="true">
        <span className="h-mini__label">paper room</span>
        <span className="seal">❧</span>
        <span className="word">Instructions</span>
        <span className="rule" />
        <span className="h-mini__cap">pack 04 · formal</span>
      </div>
    );
  if (id === "forge")
    return (
      <div className="h-mini h-mini--forge" aria-hidden="true">
        <span className="h-mini__label">foundry</span>
        <span className="caps">Plate<br />out</span>
        <span className="bar" />
        <span className="h-mini__cap">11 plates · 41ms</span>
      </div>
    );
  if (id === "kronos")
    return (
      <div className="h-mini h-mini--kronos" aria-hidden="true">
        <span className="h-mini__label">chronograph</span>
        <span className="ring" />
        <span className="num">19<i>:</i>42</span>
        <span className="h-mini__cap">plan dashed · actual solid</span>
      </div>
    );
  if (id === "study")
    return (
      <div className="h-mini h-mini--study" aria-hidden="true">
        <span className="h-mini__label">seven widgets</span>
        <span className="pt pt1" />
        <span className="pt pt2" />
        <span className="pt pt3" />
        <span className="pt pt4" />
        <span className="num">24:13</span>
        <span className="dot" />
        <span className="h-mini__cap">one ultramarine accent</span>
      </div>
    );
  return (
    <div className="h-mini h-mini--atlas" aria-hidden="true">
      <span className="h-mini__label">index</span>
      <span className="slip">
        <b>Neoclassical<br />Ledger UI</b>
        <i>web design · 412 words</i>
      </span>
      <span className="h-mini__cap">308 entries</span>
    </div>
  );
}

export function Home() {
  const nav = useNavigate();
  const { play } = useSound();
  const { push } = useToasts();
  const [q, setQ] = useState("");
  const [processing, setProcessing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const hit = useMemo(() => routeIntent(q), [q]);
  const target = hit ? metaFor(hit.world) : null;

  const send = () => {
    if (!q.trim()) {
      window.dispatchEvent(new Event("pantheon:palette"));
      return;
    }
    if (!hit || !target) {
      play("error");
      push("no room claimed that — try “deck”, “sources”, “plan”", "#8b857c");
      return;
    }
    play("transfer");
    push(`${target.sigil} ${target.name} · ${hit.verb}`, target.portalInk);
    setProcessing(true);
    window.setTimeout(() => {
      setProcessing(false);
      setQ("");
      nav(target.route);
    }, 520);
  };

  const openPalette = () => {
    play("click");
    window.dispatchEvent(new Event("pantheon:palette"));
  };

  return (
    <div className="h-room">
      <div className="h-wrap">
        <header className="h-mast">
          <div className="h-brand">
            <span className="h-brand__word">Pantheon</span>
            <span className="h-brand__sub">personal intelligence os</span>
          </div>
          <div className="h-mast__r">
            <span>tue 08 dec · 19:42</span>
            <span><b>6</b> rooms live</span>
          </div>
        </header>

        <section className="h-hero">
          <div>
            <div className="h-kicker">observatory · the hub</div>
            <h1 className="h-title">
              Six rooms,
              <br />
              <em>one spine.</em>
            </h1>
            <p className="h-dek">
              Each tool is its own environment — its own type, palette, motion and instrument. What
              they share is underneath: one artifact graph, one event log, one provenance trail.
              Say what you want; it goes to the room that does that.
            </p>

            <div className="h-stats">
              {HERO_STATS.map((s) => (
                <div key={s.label}>
                  <div className="h-stat__v">
                    {s.value}
                    {"unit" in s && s.unit ? <small>{s.unit}</small> : null}
                  </div>
                  <div className="h-stat__k">{s.label}</div>
                  <div className="h-stat__s">{s.sub}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="h-orrery">
            <Constellation />
            <span className="h-orrery__cap">seven nodes · select one to cross over</span>
          </div>
        </section>

        {/* ── the intent bar: one input, routed by meaning ──── */}
        <div className={`h-bar ${processing ? "is-sending" : ""}`}>
          <span className="h-bar__prompt" aria-hidden="true">{target ? target.sigil : "›"}</span>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => { setQ(e.target.value); if (e.target.value.length % 3 === 0) play("type"); }}
            onKeyDown={(e) => { if (e.key === "Enter") send(); if (e.key === "Escape") setQ(""); }}
            placeholder="what do you want to do?  ·  “make a deck from those sources”  ·  “plan tomorrow”"
            aria-label="Route an intent to a room"
          />
          <span className="h-bar__intent">
            {target ? (
              <>
                <i style={{ color: target.portalInk }}>{target.name}</i>
                <span>{hit?.verb}</span>
              </>
            ) : (
              <span>{q.trim() ? "reading intent…" : "no target yet"}</span>
            )}
          </span>
          <button className="h-bar__go" onClick={send} onMouseEnter={() => play("hover")} aria-label="Send">
            {processing ? <Play size={11} /> : <ArrowUpRight size={12} />}
          </button>
          <button className="h-bar__k" onClick={openPalette} onMouseEnter={() => play("hover")} title="Command palette">
            <Command size={10} /> K
          </button>
        </div>

        {/* ── portals ─────────────────────────────────────── */}
        <div className="h-section">
          <span>the rooms · <b>materials differ on purpose</b></span>
          <span>sound on · every tile speaks in its own voice</span>
        </div>

        <div className="h-tiles">
          {WORLDS.filter((w) => w.id !== "home").map((w, i) => (
            <button
              key={w.id}
              className="h-tile"
              data-tile={w.id}
              onMouseEnter={() => sound.preview(w.id, "hover")}
              onClick={() => { sound.preview(w.id, "open"); nav(w.route); }}
              aria-label={`Enter ${w.name}`}
            >
              <span className="h-tile__go"><ArrowUpRight size={11} /></span>
              <span className="h-tile__prev">
                <TileArt id={w.id} />
              </span>
              <span className="h-tile__meta">
                <span className="h-tile__row">
                  <span className="h-tile__n">{String(i + 1).padStart(2, "0")}</span>
                  <span className="h-tile__name">{w.name}</span>
                  <span className="h-tile__kick">{w.kicker}</span>
                </span>
                <span className="h-tile__vibe">{w.vibe}</span>
                <span className="h-tile__skills">
                  {w.skills.slice(0, 3).map((s) => (
                    <span key={s} className="h-tile__skill">{s}</span>
                  ))}
                </span>
              </span>
            </button>
          ))}
        </div>

        {/* ── now · inbox · artifacts ──────────────────────── */}
        <div className="h-now">
          <section className="h-panel">
            <div className="h-panel__h">
              <span>today · plan vs actual</span>
              <Link to="/kronos" className="h-pill" onClick={() => play("open")}>
                kronos <CornerRightDown size={9} />
              </Link>
            </div>
            {PLAN.slice(0, 5).map((s) => (
              <div key={s.time} className="h-row">
                <span className="h-row__t">{s.state === "now" ? "● now" : s.time}</span>
                <span className={`h-row__x ${s.state === "done" ? "is-done" : ""}`}>
                  <b>{s.title}</b>
                </span>
                <span className={`h-row__v ${s.actual > s.planned && s.planned > 0 ? "is-over" : ""}`}>
                  {s.actual}m{s.planned ? ` / ${s.planned}m` : ""}
                </span>
              </div>
            ))}
          </section>

          <section className="h-panel">
            <div className="h-panel__h">
              <span><Inbox size={9} style={{ display: "inline", verticalAlign: "-1px" }} /> inbox · {INBOX.length} unprocessed</span>
              <span className="h-pill">capture first</span>
            </div>
            {INBOX.map((c) => {
              const w = metaFor(c.tool);
              return (
                <div key={c.title} className="h-row h-row--inbox">
                  <span className="h-row__x">
                    <b>{c.title}</b>
                    <span className="h-row__m">{c.meta}</span>
                  </span>
                  <button
                    className="h-pill h-pill--act"
                    onClick={() => { play("transfer"); push(`${w.sigil} filed to ${w.name}`, w.portalInk); }}
                    onMouseEnter={() => play("hover")}
                  >
                    file
                  </button>
                </div>
              );
            })}
            <p className="h-note">
              Captures land here before they belong anywhere. Filing one writes a task in Kronos and
              links the artifact back to the source.
            </p>
          </section>

          <section className="h-panel">
            <div className="h-panel__h">
              <span>artifacts · shared spine</span>
              <Link to="/scout" className="h-pill" onClick={() => play("open")}>
                scout <CornerRightDown size={9} />
              </Link>
            </div>
            {ARTIFACTS.slice(0, 4).map((a) => (
              <div key={a.id} className="h-row h-row--art">
                <span className="h-row__x">
                  <b>{a.title}</b>
                  <span className="h-row__m">{a.kind}{a.derivedFrom ? ` · from ${a.derivedFrom}` : ""}</span>
                </span>
                <span className={`h-pill is-${a.status}`}>{a.status}</span>
              </div>
            ))}
            <p className="h-note">
              Everything links by <span style={{ color: "var(--h-dim)" }}>derived_from</span> — a deck
              traces to a claim, a claim to a source.
            </p>
          </section>
        </div>

        <footer className="h-foot">
          <span>pantheon · single user · one artifact graph</span>
          <span>
            <Link
              to="/atlas"
              onClick={() => { play("open"); push("Atlas · 308 entries", "#e8dcc2"); }}
            >
              308 skills indexed →
            </Link>
          </span>
        </footer>
      </div>
    </div>
  );
}
