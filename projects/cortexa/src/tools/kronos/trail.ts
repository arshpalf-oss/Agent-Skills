import { useEffect, useState } from "react";

export type TrailStyle = "solid" | "dashed" | "dotted" | "comet" | "glow";
export type Trail = { color: string; width: number; style: TrailStyle; reach: "today" | "selected"; flow: boolean; wedge: boolean };
export const TRAIL_COLORS = ["#ffb81f", "#ffffff", "#62e6ff", "#ff7ac8", "#b5f23d", "#ff6a4d"];
export const TRAIL_STYLES: { id: TrailStyle; label: string }[] = [{ id: "solid", label: "Solid" }, { id: "dashed", label: "Dashed" }, { id: "dotted", label: "Dotted" }, { id: "comet", label: "Comet" }, { id: "glow", label: "Glow" }];
const KEY = "axiom-kronos-trail-v1";
const DEFAULT: Trail = { color: "#ffb81f", width: 3, style: "comet", reach: "selected", flow: true, wedge: true };

export function useTrail() {
  const [t, setT] = useState<Trail>(() => { try { const r = localStorage.getItem(KEY); if (r) return { ...DEFAULT, ...(JSON.parse(r) as Partial<Trail>) }; } catch { /* blocked */ } return DEFAULT; });
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch { /* blocked */ } }, [t]);
  return { trail: t, patch: (p: Partial<Trail>) => setT((c) => ({ ...c, ...p })) };
}
