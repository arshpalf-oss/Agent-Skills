import { NavLink } from "react-router-dom";
import { Waves, Volume2, VolumeX } from "lucide-react";
import { WORLDS } from "../lib/worlds";
import { TOOL_ICONS } from "./icons";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";

const GLYPH: Record<string, string> = {
  home: "home",
  scout: "radar",
  quill: "pen",
  forge: "layers",
  kronos: "clock",
  study: "book",
  atlas: "grid",
};

/**
 * The one piece of chrome that follows you between worlds. Deliberately tiny,
 * and restyled by every world's stylesheet so it never flattens their identity.
 */
export function Dock() {
  const { play, enabled, setEnabled, ambient, toggleAmbient } = useSound();
  const { push } = useToasts();

  return (
    <nav className="dock" aria-label="Worlds">
      {WORLDS.map((w) => {
        const Icon = TOOL_ICONS[GLYPH[w.id]];
        return (
          <NavLink
            key={w.id}
            to={w.route}
            end={w.route === "/"}
            className={({ isActive }) => `dock__btn ${isActive ? "is-on" : ""}`}
            onMouseEnter={() => play("hover")}
            aria-label={`${w.name} — ${w.kicker}`}
          >
            <Icon size={14} strokeWidth={1.6} />
            <span className="dock__tip">{w.name}</span>
          </NavLink>
        );
      })}

      <span className="dock__sep" aria-hidden="true" />

      <button
        className="dock__btn"
        onClick={() => { toggleAmbient(); push(ambient ? "Room tone off" : "Room tone on"); }}
        onMouseEnter={() => play("hover")}
        aria-pressed={ambient}
        aria-label="Room tone"
      >
        <Waves size={13} strokeWidth={1.6} />
        <span className="dock__tip">Room tone</span>
      </button>
      <button
        className="dock__btn"
        onClick={() => { setEnabled(!enabled); if (!enabled) play("tick"); }}
        onMouseEnter={() => play("hover")}
        aria-pressed={enabled}
        aria-label="Sound"
      >
        {enabled ? <Volume2 size={13} strokeWidth={1.6} /> : <VolumeX size={13} strokeWidth={1.6} />}
        <span className="dock__tip">{enabled ? "Mute" : "Unmute"}</span>
      </button>
    </nav>
  );
}
