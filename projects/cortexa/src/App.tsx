import { useCallback, useEffect, useRef, useState } from "react";
import { Boundary, Loading } from "./components/Boundary";
import gsap from "gsap";
import { Gate } from "./components/Gate";
import { Home } from "./components/Home";
import { Suspense, lazy } from "react";
import { ToolWindow } from "./components/ToolWindow";
import { TOOLS } from "./lib/tools";
const ScoutWindow = lazy(() => import("./tools/scout/ScoutWindow"));
const KronosWindow = lazy(() => import("./tools/kronos/KronosWindow"));
const QuillWindow = lazy(() => import("./tools/quill/QuillWindow"));
const ForgeWindow = lazy(() => import("./tools/forge/ForgeWindow"));
const StudyWindow = lazy(() => import("./tools/study/StudyWindow"));
const AISettings = lazy(() => import("./components/AISettings").then((m) => ({ default: m.AISettings })));
import "./components/ai.css";
import { sfx } from "./lib/audio";
import { reducedMotion } from "./lib/motion";
import type { Tool } from "./lib/tools";

type Stage = "gate" | "home" | "tool";

export function App() {
  const [stage, setStage] = useState<Stage>("gate");
  const [tool, setTool] = useState<Tool | null>(null);
  const [sound, setSound] = useState(false);
  const [booted, setBooted] = useState(false);
  const wipe = useRef<SVGSVGElement>(null);
  const busy = useRef(false);
  const [aiOpen, setAiOpen] = useState(false);
  useEffect(() => { const o = () => setAiOpen(true); addEventListener("axiom-ai-open", o); return () => removeEventListener("axiom-ai-open", o); }, []);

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

  /** Kaleidoscope: 16 white wedges grow from the centre, the stage swaps underneath, they fold away. Each tool has its own pattern. */
  const go = useCallback((to: Stage, t: Tool | null, variant = 0) => {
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
    const ws = el.querySelectorAll("path");
    const FROM = ["start", "end", "edges", "center", "random"] as const;
    const from = FROM[variant % 5];
    const rot = variant % 2 ? -30 : 30;
    gsap
      .timeline({ onComplete: () => void (busy.current = false) })
      .set(el, { display: "block" })
      .fromTo(ws, { scale: 0, rotation: rot, svgOrigin: "50 50" }, { scale: 1.08, rotation: 0, svgOrigin: "50 50", duration: 0.5, stagger: { each: 0.025, from }, ease: "expo.inOut" })
      .add(swap)
      .to(ws, { scale: 0, rotation: -rot, svgOrigin: "50 50", duration: 0.55, stagger: { each: 0.02, from }, ease: "expo.inOut" }, "+=0.05")
      .set(el, { display: "none" });
  }, []);

  // hash routes: #/scout, #/quill ... so refresh, links and the Back button work
  const cur = useRef({ stage, tool }); cur.current = { stage, tool };
  const pending = useRef<Tool | null>(TOOLS.find((t) => t.id === location.hash.replace(/^#\/?/, "")) ?? null);
  useEffect(() => {
    if (stage === "home" && pending.current) { const t = pending.current; pending.current = null; const i = TOOLS.findIndex((x) => x.id === t.id); go("tool", t, i); return; }
    const want = stage === "tool" && tool ? `#/${tool.id}` : stage === "home" ? "#/" : "";
    if (want && location.hash !== want && !(want === "#/" && location.hash === "")) location.hash = want;
  }, [stage, tool, go]);
  useEffect(() => {
    const on = () => {
      const { stage: st, tool: tl } = cur.current; if (st === "gate" || busy.current) return;
      const id = location.hash.replace(/^#\/?/, ""); const t = TOOLS.find((x) => x.id === id) ?? null;
      if (t && t.id !== tl?.id) go("tool", t, TOOLS.findIndex((x) => x.id === t.id)); else if (!t && st === "tool") go("home", null);
    };
    addEventListener("hashchange", on); return () => removeEventListener("hashchange", on);
  }, [go]);

  return (
    <>
      {stage === "home" && <button type="button" className="ai-home" onClick={() => dispatchEvent(new Event("axiom-ai-open"))}><i />AI channels</button>}
      {aiOpen && <Suspense fallback={null}><AISettings onClose={() => setAiOpen(false)} /></Suspense>}
      {stage === "gate" && <Gate onEnter={enter} />}
      {stage === "home" && (
        <Home
          sound={sound}
          onToggleSound={toggleSound}
          onOpen={(t) => {
            sfx.open(Number(t.n) - 1);
            go("tool", t, Number(t.n) - 1);
          }}
          skipIntro={booted}
        />
      )}
      {stage === "tool" && tool?.id === "scout" && (
        <Boundary name="Scout" onBack={() => { sfx.back(); go("home", null); }}><Suspense fallback={<Loading />}>
          <ScoutWindow
            tool={tool}
            onBack={() => { sfx.back(); go("home", null); }}
            onSwitch={(id) => { const i = TOOLS.findIndex((t) => t.id === id); sfx.open(i); go("tool", TOOLS[i], i); }}
          />
        </Suspense></Boundary>
      )}
      {stage === "tool" && tool?.id === "kronos" && (
        <Boundary name="Kronos" onBack={() => { sfx.back(); go("home", null); }}><Suspense fallback={<Loading />}>
          <KronosWindow
            tool={tool}
            onBack={() => { sfx.back(); go("home", null); }}
            onSwitch={(id) => { const i = TOOLS.findIndex((t) => t.id === id); sfx.open(i); go("tool", TOOLS[i], i); }}
          />
        </Suspense></Boundary>
      )}
      {stage === "tool" && tool?.id === "quill" && (
        <Boundary name="Quill" onBack={() => { sfx.back(); go("home", null); }}><Suspense fallback={<Loading />}>
          <QuillWindow
            tool={tool}
            onBack={() => { sfx.back(); go("home", null); }}
            onSwitch={(id) => { const i = TOOLS.findIndex((t) => t.id === id); sfx.open(i); go("tool", TOOLS[i], i); }}
          />
        </Suspense></Boundary>
      )}
      {stage === "tool" && tool?.id === "forge" && (
        <Boundary name="Forge" onBack={() => { sfx.back(); go("home", null); }}><Suspense fallback={<Loading />}>
          <ForgeWindow
            tool={tool}
            onBack={() => { sfx.back(); go("home", null); }}
            onSwitch={(id) => { const i = TOOLS.findIndex((t) => t.id === id); sfx.open(i); go("tool", TOOLS[i], i); }}
          />
        </Suspense></Boundary>
      )}
      {stage === "tool" && tool?.id === "study" && (
        <Boundary name="Study" onBack={() => { sfx.back(); go("home", null); }}><Suspense fallback={<Loading />}>
          <StudyWindow
            tool={tool}
            onBack={() => { sfx.back(); go("home", null); }}
            onSwitch={(id) => { const i = TOOLS.findIndex((t) => t.id === id); sfx.open(i); go("tool", TOOLS[i], i); }}
          />
        </Suspense></Boundary>
      )}
      {stage === "tool" && tool && tool.id !== "scout" && tool.id !== "kronos" && tool.id !== "study" && tool.id !== "quill" && tool.id !== "forge" && (
        <ToolWindow
          tool={tool}
          onBack={() => {
            sfx.back();
            go("home", null);
          }}
        />
      )}
      <svg ref={wipe} className="wipe" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => {
          const a0 = (i / 16) * Math.PI * 2, a1 = ((i + 1) / 16) * Math.PI * 2, R = 90;
          return <path key={i} fill="#fff" d={`M50 50 L${50 + Math.cos(a0) * R} ${50 + Math.sin(a0) * R} L${50 + Math.cos(a1) * R} ${50 + Math.sin(a1) * R} Z`} />;
        })}
      </svg>
    </>
  );
}
