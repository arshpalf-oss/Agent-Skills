import { useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Portal } from "./components/Portal";
import { Boot } from "./components/Boot";
import { Dock } from "./components/Dock";
import { CommandPalette } from "./components/CommandPalette";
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
    const onOpen = () => setCmdOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pantheon:palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pantheon:palette", onOpen);
    };
  }, []);

  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }); }, [location.pathname]);

  return (
    <>
      <Boot />
      <Portal />
      <motion.main
        key={location.pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.32, delay: 0.18, ease: "linear" }}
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
      </motion.main>
      <Dock />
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
