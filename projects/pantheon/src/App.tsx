import { useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Rail } from "./components/Rail";
import { TopBar } from "./components/TopBar";
import { CommandPalette } from "./components/CommandPalette";
import { DitherField } from "./components/DitherField";
import { SoundProvider } from "./hooks/useSound";
import { ToastProvider } from "./hooks/useToasts";
import { Home } from "./pages/Home";
import { Scout } from "./pages/Scout";
import { Quill } from "./pages/Quill";
import { Forge } from "./pages/Forge";
import { Kronos } from "./pages/Kronos";
import { Study } from "./pages/Study";
import { Atlas } from "./pages/Atlas";

function Shell() {
  const location = useLocation();
  const [cmdOpen, setCmdOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname]);

  return (
    <>
      {/* atmosphere */}
      <div className="bg-stack" aria-hidden="true">
        <div className="bg-aurora" />
        <DitherField />
        <div className="bg-grid" />
        <div className="bg-vignette" />
        <div className="bg-grain" />
      </div>

      <div className="shell">
        <Rail />
        <span className="frame-rail frame-rail--l" aria-hidden="true" />
        <div className="main">
          <TopBar onCommand={() => setCmdOpen(true)} />
          <main>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              >
                <Routes location={location}>
                  <Route path="/" element={<Home />} />
                  <Route path="/scout" element={<Scout />} />
                  <Route path="/quill" element={<Quill />} />
                  <Route path="/forge" element={<Forge />} />
                  <Route path="/kronos" element={<Kronos />} />
                  <Route path="/study" element={<Study />} />
                  <Route path="/atlas" element={<Atlas />} />
                  <Route path="*" element={<Home />} />
                </Routes>
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </>
  );
}

export default function App() {
  return (
    <SoundProvider>
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </SoundProvider>
  );
}
