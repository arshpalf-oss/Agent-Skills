import { useEffect, useState, type RefObject } from "react";

/** Fullscreen for an element: real Fullscreen API where available, plus a fixed overlay class for iOS. Esc exits. */
export function useFs(ref: RefObject<HTMLElement | null>) {
  const [fs, setFs] = useState(false);
  const toggle = () => {
    const el = ref.current; if (!el) return;
    if (fs) { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); setFs(false); return; }
    setFs(true);
    if (el.requestFullscreen) void el.requestFullscreen().catch(() => {});
  };
  useEffect(() => {
    const on = () => { if (!document.fullscreenElement) setFs(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && fs) { e.stopPropagation(); if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); setFs(false); } };
    document.addEventListener("fullscreenchange", on);
    window.addEventListener("keydown", key, true);
    return () => { document.removeEventListener("fullscreenchange", on); window.removeEventListener("keydown", key, true); };
  }, [fs]);
  useEffect(() => () => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); }, []);
  return { fs, toggle };
}
