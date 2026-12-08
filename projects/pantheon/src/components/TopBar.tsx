import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Search, Volume2, VolumeX, Waves } from "lucide-react";
import { USER } from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";
import { KeyCap } from "./Bits";

const LABELS: Record<string, [string, string]> = {
  "/": ["Workspace", "Now"],
  "/scout": ["Scout", "Research & verification"],
  "/quill": ["Quill", "Writing desk"],
  "/forge": ["Forge", "Artifact renderer"],
  "/kronos": ["Kronos", "Time & close-out"],
  "/study": ["Study Desk", "Lectures & recall"],
  "/atlas": ["Atlas", "Skill library"],
};

export function TopBar({ onCommand }: { onCommand: () => void }) {
  const { pathname } = useLocation();
  const { play, enabled, setEnabled, ambient, toggleAmbient } = useSound();
  const { push } = useToasts();
  const [now, setNow] = useState(new Date("2026-12-08T19:42:00+05:30"));

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow((d) => new Date(d.getTime() + 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const [tool, desc] = LABELS[pathname] ?? ["Workspace", "Unknown"];

  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand__word">Pantheon</span>
        <span className="brand__sub">personal intelligence os</span>
      </div>

      <div className="crumbs" aria-label="Location">
        <span>{tool}</span>
        <span className="crumbs__sep">/</span>
        <span style={{ color: "var(--ink-faint)" }}>{desc}</span>
      </div>

      <div className="topbar__spacer" />

      <button
        className="cmd-trigger"
        onClick={() => {
          play("open");
          onCommand();
        }}
        aria-label="Open command palette"
      >
        <Search size={13} strokeWidth={1.6} />
        <span className="label">Ask, or run a command…</span>
        <span className="right row gap-4">
          <KeyCap>⌘</KeyCap>
          <KeyCap>K</KeyCap>
        </span>
      </button>

      <div className="sysclock" aria-label="Local time">
        <span className="sysclock__time">
          {now.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
            timeZone: "Asia/Kolkata",
          })}
          <span style={{ color: "var(--ink-ghost)" }}> IST</span>
        </span>
        <span className="sysclock__meta">
          {now.toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short" })} · {USER.program}
        </span>
      </div>

      <button
        className={`icon-btn ${ambient ? "is-on" : ""}`}
        onClick={() => {
          toggleAmbient();
          push(ambient ? "Ambient bed off" : "Ambient bed on");
        }}
        onMouseEnter={() => play("hover")}
        aria-label="Toggle ambient bed"
        title="Ambient bed"
      >
        <Waves size={15} strokeWidth={1.6} />
      </button>

      <button
        className={`icon-btn ${enabled ? "is-on" : ""}`}
        onClick={() => {
          setEnabled(!enabled);
          if (!enabled) play("tick");
        }}
        onMouseEnter={() => play("hover")}
        aria-label="Toggle sound"
        title="Sound"
      >
        {enabled ? <Volume2 size={15} strokeWidth={1.6} /> : <VolumeX size={15} strokeWidth={1.6} />}
      </button>

      <div
        style={{
          width: 30,
          height: 30,
          borderRadius: 99,
          display: "grid",
          placeItems: "center",
          fontFamily: "var(--mono)",
          fontSize: 10,
          letterSpacing: "0.04em",
          color: "#14100a",
          background: "linear-gradient(150deg, #e6cf9e, #b9985a)",
          border: "1px solid rgba(255,255,255,0.25)",
          boxShadow: "0 4px 14px -6px rgba(216,184,120,0.7)",
        }}
        aria-label={USER.name}
        title={`${USER.name} · ${USER.institution}`}
      >
        AM
      </div>
    </header>
  );
}
