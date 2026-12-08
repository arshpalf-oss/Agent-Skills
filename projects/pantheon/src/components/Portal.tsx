import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { metaFor, worldForPath } from "../lib/worlds";
import { useSound } from "../hooks/useSound";

/**
 * The doorway between worlds. A hard wipe in the destination world's own
 * colour and typeface, with that world's signature transition sound.
 */
export function Portal() {
  const { pathname } = useLocation();
  const { setWorld, play } = useSound();
  const [passing, setPassing] = useState<{ key: string; sigil: string; bg: string; ink: string; font: string; weight: number } | null>(null);
  const [first, setFirst] = useState(true);

  useEffect(() => {
    const world = worldForPath(pathname);
    document.body.dataset.world = world;
    setWorld(world);
    if (first) {
      setFirst(false);
      return;
    }
    const m = metaFor(world);
    setPassing({
      key: `${world}-${Date.now()}`,
      sigil: m.sigil,
      bg: m.portalBg,
      ink: m.portalInk,
      font: m.portalFont,
      weight: m.portalWeight,
    });
    play("whoosh");
    const id = window.setTimeout(() => setPassing(null), 660);
    return () => window.clearTimeout(id);
  }, [pathname, setWorld, play, first]);

  useEffect(() => {
    document.body.dataset.world = worldForPath(pathname);
  }, [pathname]);

  return (
    <AnimatePresence>
      {passing && (
        <motion.div
          key={passing.key}
          className="portal"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.1 }}
          aria-hidden="true"
          style={{
            ["--portal-bg" as string]: passing.bg,
            ["--portal-ink" as string]: passing.ink,
            ["--portal-font" as string]: passing.font,
            ["--portal-weight" as string]: passing.weight,
          }}
        >
          <div className="portal__veil" />
          <div className="portal__mark">
            <span>{passing.sigil}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
