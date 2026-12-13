import { Component, type ReactNode } from "react";

/** Keeps one tool's crash from blanking the whole app: shows what failed and a way back. */
export class Boundary extends Component<{ name: string; onBack: () => void; children: ReactNode }, { err: string | null }> {
  state = { err: null as string | null };
  static getDerivedStateFromError(e: unknown) { return { err: e instanceof Error ? e.message : String(e) }; }
  componentDidCatch(e: unknown) { console.error(`${this.props.name} crashed`, e); }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div style={{ position: "fixed", inset: 0, zIndex: 80, background: "#0d0f12", color: "#e9e7e2", display: "grid", placeContent: "center", gap: 14, padding: 24, textAlign: "center", font: "14px system-ui,sans-serif" }}>
        <b style={{ fontSize: 18 }}>{this.props.name} hit an error</b>
        <code style={{ color: "#8b919b", maxWidth: 520, wordBreak: "break-word" }}>{this.state.err}</code>
        <button onClick={this.props.onBack} style={{ justifySelf: "center", padding: "10px 18px", borderRadius: 8, border: "1px solid #323943", background: "none", color: "inherit", cursor: "pointer" }}>Back to Axiom</button>
      </div>
    );
  }
}
export const Loading = () => <div style={{ position: "fixed", inset: 0, zIndex: 70, background: "#0d0f12", display: "grid", placeContent: "center", color: "#8b919b", font: "12px ui-monospace,monospace", letterSpacing: ".3em", textTransform: "uppercase" }}>Loading</div>;
