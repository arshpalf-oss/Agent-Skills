import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search, Sparkles } from "lucide-react";
import skillsRaw from "../data/skills.json";
import { useSound } from "../hooks/useSound";

type Skill = {
  id: string;
  name: string;
  title: string;
  description: string;
  category: string;
  path: string;
  words: number;
  hasDemo: boolean;
  hasReferences: boolean;
};

const SKILLS = skillsRaw as unknown as Skill[];

const CAT: Record<string, string> = {
  "web-design": "web",
  "game-development": "games",
  "3d": "3d",
  "overall-looks": "craft",
  illustration: "illustration",
  "video-editing": "video",
  "procedural-film": "film",
  ui: "ui",
  media: "media",
  "motion-direction": "motion",
  codex: "codex",
  workflow: "workflow",
};

const label = (c: string) => CAT[c] ?? c;

/**
 * The vault — every technique in the repo, searchable and filterable.
 * Filtering is a layout animation, so the grid re-flows instead of blinking.
 */
export function Vault() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const [limit, setLimit] = useState(9);
  const [open, setOpen] = useState<string | null>(SKILLS[0]?.id ?? null);
  const { play } = useSound();

  const cats = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of SKILLS) m.set(s.category, (m.get(s.category) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7);
  }, []);

  const hits = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return SKILLS.filter((s) => {
      if (cat && s.category !== cat) return false;
      if (!needle) return true;
      return (
        s.name.toLowerCase().includes(needle) ||
        s.title.toLowerCase().includes(needle) ||
        s.description.toLowerCase().includes(needle)
      );
    });
  }, [q, cat]);

  const shown = hits.slice(0, limit);

  return (
    <div className="vault">
      <div className="vault__bar" data-rv>
        <label className="vault__search">
          <Search size={14} strokeWidth={1.6} />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setLimit(9); if (e.target.value.length % 3 === 0) play("type"); }}
            placeholder="search 308 techniques — cloth, bloom, ken burns, ledger…"
            aria-label="Search the skill index"
          />
          <span className="vault__hits">{hits.length}</span>
        </label>

        <div className="vault__chips">
          <button
            type="button"
            className={`chip ${cat === null ? "is-on" : ""}`}
            onClick={() => { setCat(null); setLimit(9); play("tick"); }}
          >
            all <i>308</i>
          </button>
          {cats.map(([c, n]) => (
            <button
              key={c}
              type="button"
              className={`chip ${cat === c ? "is-on" : ""}`}
              onClick={() => { setCat(cat === c ? null : c); setLimit(9); play("tick"); }}
              onPointerEnter={() => play("hover")}
            >
              {label(c)} <i>{n}</i>
            </button>
          ))}
        </div>
      </div>

      <motion.div className="vault__grid" layout>
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((s, n) => {
            const isOpen = open === s.id;
            return (
              <motion.article
                key={s.id}
                layout
                initial={{ opacity: 0, y: 14, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.34, delay: Math.min(n, 8) * 0.02, ease: [0.22, 1, 0.36, 1] }}
                className={`vcard ${isOpen ? "is-open" : ""}`}
                onPointerEnter={() => play("hover")}
              >
                <button
                  type="button"
                  className="vcard__head"
                  onClick={() => { setOpen(isOpen ? null : s.id); play(isOpen ? "close" : "open"); }}
                  aria-expanded={isOpen}
                >
                  <span className="vcard__cat">{label(s.category)}</span>
                  <h4 className="vcard__title">{s.title}</h4>
                  <span className="vcard__meta">
                    {s.words.toLocaleString()} words
                    {s.hasDemo && <i title="has a demo">demo</i>}
                    {s.hasReferences && <i title="has reference images">refs</i>}
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      className="vcard__body"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <p>{s.description}</p>
                      <code>{s.path}</code>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.article>
            );
          })}
        </AnimatePresence>
      </motion.div>

      {hits.length === 0 && (
        <p className="vault__none">
          <Sparkles size={14} /> nothing filed under that — try “cloth”, “bloom”, “film”.
        </p>
      )}

      {limit < hits.length && (
        <button type="button" className="vault__more" onClick={() => { setLimit((l) => l + 12); play("click"); }}>
          show {Math.min(12, hits.length - limit)} more
          <span>{hits.length - limit} left</span>
        </button>
      )}
    </div>
  );
}
