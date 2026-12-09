import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { sound, type Voice, type World } from "../audio/SoundEngine";

type SoundCtx = {
  play: (v: Voice) => void;
  /** the room-change gesture: riser, impact, bell */
  portal: (depth?: number) => void;
  world: World;
  setWorld: (w: World) => void;
  enabled: boolean;
  setEnabled: (on: boolean) => void;
  ambient: boolean;
  toggleAmbient: () => void;
};

const Ctx = createContext<SoundCtx | null>(null);

export function SoundProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabledState] = useState<boolean>(() => {
    try { return localStorage.getItem("pantheon.sound") !== "off"; } catch { return true; }
  });
  const [ambient, setAmbient] = useState(false);
  const [world, setWorldState] = useState<World>("home");

  useEffect(() => {
    const unlock = () => sound.init();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    sound.setEnabled(enabled);
    try { localStorage.setItem("pantheon.sound", enabled ? "on" : "off"); } catch { /* ignore */ }
  }, [enabled]);

  const play = useCallback((v: Voice) => sound.play(v), []);
  const portal = useCallback((depth = 1) => sound.portal(depth), []);
  const setWorld = useCallback((w: World) => {
    sound.setWorld(w);
    setWorldState(w);
  }, []);
  const toggleAmbient = useCallback(() => setAmbient(sound.toggleAmbient()), []);

  const value = useMemo(
    () => ({ play, portal, world, setWorld, enabled, setEnabled: setEnabledState, ambient, toggleAmbient }),
    [play, world, setWorld, enabled, ambient, toggleAmbient],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSound() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useSound must be used inside <SoundProvider>");
  return ctx;
}
