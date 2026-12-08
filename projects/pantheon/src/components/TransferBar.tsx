import { ArrowUpRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { TOOLS, type ToolId } from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";
import { TOOL_ICONS } from "./icons";

/**
 * Cross-tool handoff. In the real system this is
 * POST /artifacts/:id/derive { target } — a new artifact linked by
 * `derived_from` that inherits the selected context bundle.
 */
export function TransferBar({
  targets = ["quill", "forge", "kronos"],
  context,
  label = "Derive",
}: {
  targets?: ToolId[];
  context: string;
  label?: string;
}) {
  const nav = useNavigate();
  const { play } = useSound();
  const { push } = useToasts();

  return (
    <div className="transfer">
      <span className="transfer__label">{label}</span>
      {targets.map((id) => {
        const tool = TOOLS.find((t) => t.id === id)!;
        const Icon = TOOL_ICONS[tool.glyph];
        return (
          <button
            key={id}
            className="btn btn--sm btn--rim"
            style={{ ["--accent" as string]: tool.accent }}
            onClick={() => {
              play("transfer");
              push(`${context} → ${tool.name} · context bundled`, tool.accent);
              window.setTimeout(() => nav(tool.route), 260);
            }}
            title={`Send to ${tool.name}`}
          >
            <Icon size={12} strokeWidth={1.7} />
            {tool.name}
            <ArrowUpRight size={11} style={{ opacity: 0.6 }} />
          </button>
        );
      })}
      <span className="micro" style={{ marginLeft: "auto", color: "var(--ink-ghost)" }}>
        provenance carried
      </span>
    </div>
  );
}
