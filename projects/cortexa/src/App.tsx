import { useCallback, useRef, useState } from "react";
import gsap from "gsap";
import { Gate } from "./components/Gate";
import { Home } from "./components/Home";
import { ToolWindow } from "./components/ToolWindow";
import { sfx } from "./lib/audio";
import { reducedMotion } from "./lib/motion";
import type { Tool } from "./lib/tools";

type Stage = "gate" | "home" | "tool";

export function App() {
  const [stage, setStage] = useState<Stage>("gate");
  const [tool, setTool] = useState<Tool | null>(null);
  const [sound, setSound] = useState(false);
  const [booted, setBooted] = useState(false);
  const wipe = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  const enter = (withSound: boolean) => {
    sfx.init(withSound);
    setSound(withSound);
    if (withSound) sfx.boot();
    setStage("home");
  };

  const toggleSound = () => {
    const next = !sound;
    if (next) sfx.init(true);
    else sfx.setMuted(true);
    setSound(next);
    sfx.toggle(next);
  };

  /** A full-screen white panel wipes up, the stage swaps underneath, then it wipes away. */
  const go = useCallback((to: Stage, t: Tool | null) => {
    const el = wipe.current;
    if (!el || busy.current) return;
    busy.current = true;
    const swap = () => {
      setTool(t);
      setStage(to);
      setBooted(true);
    };
    if (reducedMotion()) {
      swap();
      busy.current = false;
      return;
    }
    gsap
      .timeline({ onComplete: () => void (busy.current = false) })
      .set(el, { transformOrigin: "50% 100%", display: "block" })
      .fromTo(el, { scaleY: 0 }, { scaleY: 1, duration: 0.55, ease: "expo.inOut" })
      .add(swap)
      .set(el, { transformOrigin: "50% 0%" })
      .to(el, { scaleY: 0, duration: 0.7, ease: "expo.inOut" }, "+=0.08")
      .set(el, { display: "none" });
  }, []);

  return (
    <>
      {stage === "gate" && <Gate onEnter={enter} />}
      {stage === "home" && (
        <Home
          sound={sound}
          onToggleSound={toggleSound}
          onOpen={(t) => {
            sfx.open(Number(t.n) - 1);
            go("tool", t);
          }}
          skipIntro={booted}
        />
      )}
      {stage === "tool" && tool && (
        <ToolWindow
          tool={tool}
          onBack={() => {
            sfx.back();
            go("home", null);
          }}
        />
      )}
      <div ref={wipe} className="wipe" aria-hidden="true" />
    </>
  );
}
