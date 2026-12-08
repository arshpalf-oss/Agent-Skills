import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { sound, type Voice } from "../audio/SoundEngine";

type SoundCtx = {
  play: (v: Voice) => void;
  enabled: boolean;
  setEnabled: (on: boolean) => void;
  ambient: boolean;
  toggleAmbient: () => void;
  volume: number;
  setVolume: (v: number) => void;
};

const Ctx = createContext<SoundCtx | null>(null);

const STORE = "pantheon.sound";

export function SoundProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabledState] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORE) !== "off";
    } catch {
      return true;
    }
  });
  const [ambient, setAmbient] = useState(false);
  const [volume, setVolumeState] = useState(0.5);

  // unlock the audio context on the first gesture (autoplay policy)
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
    try {
      localStorage.setItem(STORE, enabled ? "on" : "off");
    } catch {
      /* ignore */
    }
  }, [enabled]);

  useEffect(() => {
    sound.setVolume(volume);
  }, [volume]);

  const play = useCallback((v: Voice) => sound.play(v), []);

  const toggleAmbient = useCallback(() => {
    setAmbient(sound.toggleAmbient());
  }, []);

  const value = useMemo(
    () => ({
      play,
      enabled,
      setEnabled: setEnabledState,
      ambient,
      toggleAmbient,
      volume,
      setVolume: setVolumeState,
    }),
    [play, enabled, ambient, toggleAmbient, volume],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSound() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useSound must be used inside <SoundProvider>");
  return ctx;
}
