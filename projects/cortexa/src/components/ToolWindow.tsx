import { useEffect } from "react";
import type { Tool } from "../lib/tools";

/**
 * Placeholder for a tool's own window. Each tool gets a completely separate page and identity;
 * they are built one at a time, so this only proves the route and transition work.
 */
export function ToolWindow({ tool, onBack }: { tool: Tool; onBack: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onBack();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onBack]);
  return (
    <main className="toolwin">
      <span className="mono">{tool.n} / {tool.tag.toUpperCase()}</span>
      <h1>{tool.name}</h1>
      <p>This window has not been built yet. It is next in the queue.</p>
      <button className="btn dark" onClick={onBack}>Back to Axiom (Esc)</button>
    </main>
  );
}
