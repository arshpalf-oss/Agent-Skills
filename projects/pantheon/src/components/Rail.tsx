import { NavLink, useLocation } from "react-router-dom";
import { House, Volume2, VolumeX, Waves, UserRound } from "lucide-react";
import { TOOLS } from "../data/mock";
import { TOOL_ICONS } from "./icons";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";

export function Rail() {
  const { play, enabled, setEnabled, ambient, toggleAmbient } = useSound();
  const { push } = useToasts();
  const { pathname } = useLocation();

  return (
    <nav className="rail" aria-label="Tools">
      <NavLink to="/" className="rail-mark" aria-label="Pantheon home" onClick={() => play("open")}>
        Π
      </NavLink>

      <div className="rail-nav">
        <NavLink
          to="/"
          end
          className={({ isActive }) => `rail-btn ${isActive ? "is-active" : ""}`}
          style={{ ["--tool" as string]: "var(--brass)" }}
          onMouseEnter={() => play("hover")}
          onClick={() => play("tick")}
        >
          <House size={17} strokeWidth={1.5} />
          <span className="rail-btn__label">Home</span>
        </NavLink>

        <div style={{ height: 1, width: 26, background: "var(--line)", margin: "7px 0" }} />

        {TOOLS.map((tool) => {
          const Icon = TOOL_ICONS[tool.glyph];
          return (
            <NavLink
              key={tool.id}
              to={tool.route}
              className={({ isActive }) => `rail-btn ${isActive ? "is-active" : ""}`}
              style={{ ["--tool" as string]: tool.accent }}
              onMouseEnter={() => play("hover")}
              onClick={() => {
                if (pathname !== tool.route) play("open");
              }}
            >
              <Icon size={17} strokeWidth={1.5} />
              <span className="rail-btn__label">{tool.name}</span>
            </NavLink>
          );
        })}
      </div>

      <div className="rail-spacer" />

      <div className="rail-foot">
        <button
          className={`icon-btn ${ambient ? "is-on" : ""}`}
          onClick={() => {
            toggleAmbient();
            push(ambient ? "Ambient bed off" : "Ambient bed on · 55 Hz drone");
          }}
          onMouseEnter={() => play("hover")}
          aria-pressed={ambient}
          aria-label="Toggle ambient sound bed"
          title="Ambient bed"
        >
          <Waves size={16} strokeWidth={1.5} />
        </button>
        <button
          className={`icon-btn ${enabled ? "is-on" : ""}`}
          onClick={() => {
            setEnabled(!enabled);
            if (!enabled) play("tick");
            push(enabled ? "Sound muted" : "Sound on");
          }}
          onMouseEnter={() => play("hover")}
          aria-pressed={enabled}
          aria-label="Toggle interface sound"
          title="Sound"
        >
          {enabled ? <Volume2 size={16} strokeWidth={1.5} /> : <VolumeX size={16} strokeWidth={1.5} />}
        </button>
        <button
          className="icon-btn"
          onClick={() => {
            play("success");
            push("Single-user mode · local profile", "var(--brass)");
          }}
          onMouseEnter={() => play("hover")}
          aria-label="Account"
          title="Account"
        >
          <UserRound size={16} strokeWidth={1.5} />
        </button>
      </div>
    </nav>
  );
}
