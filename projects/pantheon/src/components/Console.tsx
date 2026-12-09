import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, Check, Pause, Play, Send, Timer, X } from "lucide-react";
import { ARTIFACTS, HERO_STATS, INBOX, USER } from "../data/mock";
import { routeIntent } from "../lib/intent";
import { metaFor } from "../lib/worlds";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";
import { TOOL_ICONS } from "./icons";

export type ToolKey = "capture" | "focus" | "queue" | "sources" | "review" | "palette";

export const CONSOLE_TOOLS: { id: ToolKey; name: string; line: string }[] = [
  { id: "capture", name: "Capture", line: "One line in, the right room out" },
  { id: "focus", name: "Focus", line: "A session that logs itself" },
  { id: "queue", name: "Queue", line: "Artifacts waiting on you" },
  { id: "sources", name: "Sources", line: "What your claims rest on" },
  { id: "review", name: "Review", line: "Close the day honestly" },
  { id: "palette", name: "Palette", line: "Every command, one field" },
];

const TITLES: Record<ToolKey, { n: string; title: string; note: string }> = {
  capture: { n: "01", title: "Capture", note: "Nothing is filed by hand. Say what it is and the room is chosen for you." },
  focus: { n: "02", title: "Focus", note: "Twenty-five minutes on one thing. The session writes itself into Kronos." },
  queue: { n: "03", title: "Queue", note: "Artifacts that exist but are not finished, and what each one is waiting for." },
  sources: { n: "04", title: "Sources", note: "Every claim in the workspace points at one of these." },
  review: { n: "05", title: "Review", note: "The day as it actually happened, not as it was planned." },
  palette: { n: "06", title: "Palette", note: "The whole workspace is a keyboard shortcut away." },
};

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export function Console({ tool, onClose }: { tool: ToolKey | null; onClose: () => void }) {
  const nav = useNavigate();
  const { play, portal } = useSound();
  const { push } = useToasts();
  const panelRef = useRef<HTMLDivElement>(null);

  /* capture */
  const [text, setText] = useState("");
  const [filed, setFiled] = useState<{ text: string; world: string; at: string }[]>([]);
  const intent = routeIntent(text);

  /* focus */
  const [left, setLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState<number[]>([25, 25]);

  /* queue */
  const [queue, setQueue] = useState(
    ARTIFACTS.slice(0, 4).map((a) => ({ ...a, state: a.status })),
  );

  /* sources */
  const [verdicts, setVerdicts] = useState<Record<string, "holds" | "disputed">>({
    s1: "holds",
    s2: "holds",
    s3: "disputed",
    s4: "holds",
    s5: "disputed",
  });

  /* review */
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setLeft((v) => {
        if (v <= 1) {
          setRunning(false);
          setSessions((s) => [...s, 5]);
          play("success");
          push("25 minutes logged to Kronos", "#d8b878");
          return 25 * 60;
        }
        return v - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, play, push]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const SOURCES = [
    { id: "s1", name: "Economic Survey 2025–26, ch. 4", host: "indiabudget.gov.in", used: 4, age: "2d" },
    { id: "s2", name: "Bain · quick-commerce unit economics", host: "bain.com", used: 3, age: "5d" },
    { id: "s3", name: "Redseer Q3 dark-store note", host: "redseer.com", used: 2, age: "11d" },
    { id: "s4", name: "RBI retail payments bulletin", host: "rbi.org.in", used: 2, age: "1d" },
    { id: "s5", name: "Trade press · basket-size claims", host: "yourstory.com", used: 1, age: "18d" },
  ];

  const body = () => {
    if (!tool) return null;

    if (tool === "capture") {
      return (
        <>
          <label className="con__label" htmlFor="con-capture">What came in?</label>
          <textarea
            id="con-capture"
            className="con__field"
            rows={3}
            value={text}
            placeholder="“the Tier-2 basket sizes in the Redseer note look wrong”"
            onChange={(e) => { setText(e.target.value); if (e.target.value.length % 4 === 0) play("type"); }}
          />
          <div className="con__route">
            <span className="con__route-k">routes to</span>
            {intent ? (
              <>
                <b style={{ color: metaFor(intent.world).portalInk }}>{metaFor(intent.world).name}</b>
                <span className="con__route-v">{intent.verb}</span>
              </>
            ) : (
              <span className="con__route-v">{text.trim() ? "nothing yet — name the artifact" : "waiting"}</span>
            )}
          </div>
          <button
            className="con__act"
            disabled={!text.trim()}
            onClick={() => {
              const at = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
              setFiled((f) => [{ text: text.trim(), world: intent ? metaFor(intent.world).name : "Inbox", at }, ...f]);
              setText("");
              play("success");
              push(`filed → ${intent ? metaFor(intent.world).name : "Inbox"}`, "#d8b878");
            }}
          >
            <Send size={13} /> File it
          </button>

          <ul className="con__list">
            {filed.map((f, i) => (
              <li key={i}>
                <span className="con__list-t">{f.text}</span>
                <span className="con__list-m">{f.world} · {f.at}</span>
              </li>
            ))}
            {!filed.length && INBOX.slice(0, 2).map((n) => (
              <li key={n.title} className="is-inherited">
                <span className="con__list-t">{n.title}</span>
                <span className="con__list-m">{n.meta}</span>
              </li>
            ))}
          </ul>
        </>
      );
    }

    if (tool === "focus") {
      const p = 1 - left / (25 * 60);
      return (
        <>
          <div className="con__dial" style={{ ["--p" as string]: `${p * 100}%` }}>
            <div className="con__dial-in">
              <span className="con__clock">{fmt(left)}</span>
              <span className="con__dial-k">{running ? "in session" : <LiveSeconds />}</span>
            </div>
          </div>
          <div className="con__row">
            <button className="con__act" onClick={() => { setRunning((r) => !r); play(running ? "click" : "open"); }}>
              {running ? <Pause size={13} /> : <Play size={13} />} {running ? "Pause" : "Start"}
            </button>
            <button className="con__ghost" onClick={() => { setLeft(25 * 60); setRunning(false); play("close"); }}>
              <Timer size={13} /> Reset
            </button>
          </div>
          <div className="con__stats">
            <div><b>{sessions.length}</b><span>sessions today</span></div>
            <div><b>{Math.round((sessions.reduce((a, b) => a + b, 0) / 60) * 10) / 10}h</b><span>logged</span></div>
          </div>
          <p className="con__foot">Each finished session posts to Kronos as a real slot, so the evening close-out has something to reconcile against.</p>
        </>
      );
    }

    if (tool === "queue") {
      return (
        <>
          <ul className="con__queue">
            {queue.map((a) => (
              <li key={a.id}>
                <div>
                  <span className="con__queue-t">{a.title}</span>
                  <span className="con__queue-m">{a.kind} · {a.meta}</span>
                </div>
                <button
                  className={`con__chip ${a.state === "ready" ? "is-ready" : a.state === "verified" ? "is-verified" : ""}`}
                  onClick={() => {
                    const next = a.state === "draft" ? "verified" : a.state === "verified" ? "ready" : "draft";
                    setQueue((q) => q.map((x) => (x.id === a.id ? { ...x, state: next } : x)));
                    play("tick");
                  }}
                >
                  {a.state === "ready" ? <Check size={11} /> : null}
                  {a.state}
                </button>
              </li>
            ))}
          </ul>
          <button
            className="con__act"
            onClick={() => {
              play("transfer");
              push("3 artifacts queued for Forge", "#ff7a5c");
              nav("/forge");
            }}
          >
            <ArrowUpRight size={13} /> Send the ready ones to Forge
          </button>
        </>
      );
    }

    if (tool === "sources") {
      return (
        <>
          <ul className="con__sources">
            {SOURCES.map((s) => {
              const v = verdicts[s.id];
              return (
                <li key={s.id}>
                  <button
                    className={`con__verdict ${v === "disputed" ? "is-bad" : ""}`}
                    onClick={() => {
                      setVerdicts((v) => ({ ...v, [s.id]: v[s.id] === "holds" ? "disputed" : "holds" }));
                      play("tick");
                    }}
                    aria-label={`Toggle verdict for ${s.name}`}
                  >
                    {v === "holds" ? "holds" : "disputed"}
                  </button>
                  <div>
                    <span className="con__src-n">{s.name}</span>
                    <span className="con__src-m">{s.host} · rests {s.used} claims · read {s.age} ago</span>
                  </div>
                </li>
              );
            })}
          </ul>
          <button
            className="con__act"
            onClick={() => { portal(0.8); push("sending disputed claims to Scout", "#7fe3ff"); nav("/scout"); }}
          >
            <ArrowUpRight size={13} /> Re-verify in Scout
          </button>
        </>
      );
    }

    if (tool === "review") {
      return (
        <>
          <div className="con__review">
            {HERO_STATS.map((s) => (
              <div key={s.label}>
                <b>{s.value}<small>{s.unit ?? ""}</small></b>
                <span>{s.label}</span>
                <em>{s.sub}</em>
              </div>
            ))}
          </div>
          <p className="con__foot">
            {USER.short}, you planned {5} h {15} m and recorded {4} h {11} m. The 18-minute overrun on research paid for itself:
            it produced the deck you are presenting on Thursday.
          </p>
          <button
            className="con__act"
            disabled={closed}
            onClick={() => {
              setClosed(true);
              play("chime");
              push("day closed · tomorrow planned from what happened", "#d8b878");
            }}
          >
            <Check size={13} /> {closed ? "Day closed" : "Close the day"}
          </button>
        </>
      );
    }

    const cmds = [
      ["⌘ K", "Every command"],
      ["G then S", "Scout"],
      ["G then Q", "Quill"],
      ["G then K", "Kronos"],
      ["⌘ /", "Sound on or off"],
      ["Esc", "Close anything"],
    ];
    return (
      <>
        <ul className="con__keys">
          {cmds.map(([k, v]) => (
            <li key={k}><kbd>{k}</kbd><span>{v}</span></li>
          ))}
        </ul>
        <button
          className="con__act"
          onClick={() => { play("open"); window.dispatchEvent(new Event("pantheon:palette")); onClose(); }}
        >
          Open the palette
        </button>
      </>
    );
  };

  const meta = tool ? TITLES[tool] : null;
  const Icon = tool ? TOOL_ICONS[tool === "capture" ? "radar" : tool === "focus" ? "clock" : tool === "queue" ? "layers" : tool === "sources" ? "pen" : tool === "review" ? "book" : "grid"] : TOOL_ICONS.grid;

  return (
    <AnimatePresence>
      {tool && meta && (
        <>
          <motion.div
            className="con__scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <motion.aside
            className="con"
            ref={panelRef}
            role="dialog"
            aria-label={meta.title}
            initial={{ x: 60, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 60, opacity: 0 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className="con__head">
              <span className="con__n">{meta.n}</span>
              <h2 className="con__title">{meta.title}</h2>
              <button className="con__x" onClick={onClose} aria-label="Close">
                <X size={15} />
              </button>
            </header>
            <p className="con__note"><Icon size={13} /> {meta.note}</p>
            <div className="con__body">{body()}</div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

/** the clock in the focus ring, isolated so the drawer does not re-render every second */
function LiveSeconds() {
  const [s, setS] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setS((v) => v + 1), 1000);
    return () => window.clearInterval(id);
  }, []);
  return <>19:42:{String((8 + s) % 60).padStart(2, "0")}</>;
}
