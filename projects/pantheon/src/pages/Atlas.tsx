import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { SKILL_USAGE, toolById } from "../data/mock";
import skillsRaw from "../data/skills.json";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";
import { SplitText } from "../components/SplitText";
import { useReveal } from "../motion/useReveal";
import { Marquee } from "../components/Marquee";

type Skill = {
  id: string; name: string; title: string; description: string;
  category: string; path: string; folder: string; words: number;
  hasDemo: boolean; hasReferences: boolean;
};

const SKILLS = skillsRaw as unknown as Skill[];

const CAT_LABEL: Record<string, string> = {
  "web-design": "web design", "game-development": "game dev", "3d": "3d",
  codex: "codex", illustration: "illustration", "video-editing": "video",
  "procedural-film": "film", "game-combat": "combat", ui: "ui", media: "media",
  "overall-looks": "craft", "motion-direction": "motion", remocn: "remotion",
  workflow: "workflow", "mac-development": "mac",
};

export function Atlas() {
  const { play } = useSound();
  const { push } = useToasts();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const [limit, setLimit] = useState(36);
  const [sel, setSel] = useState<Skill | null>(SKILLS[0]);
  useReveal([q, cat]);

  const cats = useMemo(() => {
    const m = new Map<string, number>();
    SKILLS.forEach((s) => m.set(s.category, (m.get(s.category) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, []);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return SKILLS.filter((s) => {
      if (cat && s.category !== cat) return false;
      if (!t) return true;
      return s.name.includes(t) || s.title.toLowerCase().includes(t) || s.description.toLowerCase().includes(t);
    });
  }, [q, cat]);

  const wired = Object.keys(SKILL_USAGE).length;
  const demos = SKILLS.filter((s) => s.hasDemo).length;

  return (
    <div className="a-room">
      <div className="a-wrap">
        <header className="a-mast">
          <div>
            <div className="a-mast__k">The index · every SKILL.md in the repository</div>
            <h1 className="a-title">
              {SKILLS.length} entries,{" "}
              <em><SplitText text="none wasted" stagger={0.05} delay={0.1} /></em>.
            </h1>
          </div>
          <div className="a-mast__r">
            <div><b>{wired}</b> wired into tools</div>
            <div><b>{demos}</b> with live demos</div>
            <div><b>{cats.length}</b> classifications</div>
          </div>
        </header>

        <div className="a-band">
          <Marquee speed={52000}>
            {cats.map(([name, n]) => (
              <span key={name} className="a-band__i">
                <i>{String(n).padStart(3, "0")}</i> {name}
              </span>
            ))}
            <span className="a-band__i a-band__i--sum">
              <i>{String(SKILLS.length).padStart(3, "0")}</i> indexed · {cats.length} classifications · 0 wasted
            </span>
          </Marquee>
        </div>

        <div className="a-bar">
          <div className="a-search">
            <Search size={13} style={{ color: "rgba(232,220,194,0.4)" }} />
            <input
              value={q}
              onChange={(e) => { setQ(e.target.value); setLimit(36); if (e.target.value.length % 3 === 0) play("type"); }}
              placeholder="search 308 entries — ink, lens, gaussian, spaced…"
              aria-label="Search the index"
            />
          </div>
          <div className="a-tabs">
            <button className={`a-tab ${cat === null ? "is-on" : ""}`} onClick={() => { setCat(null); play("tick"); }}>
              all<span>{SKILLS.length}</span>
            </button>
            {cats.map(([c, n]) => (
              <button
                key={c}
                className={`a-tab ${cat === c ? "is-on" : ""}`}
                onClick={() => { setCat(c === cat ? null : c); setLimit(36); play("tick"); }}
              >
                {CAT_LABEL[c] ?? c}<span>{n}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ── selected slip ──────────────────────────────── */}
        {sel && (
          <article className="a-slip" data-rv>
            <div className="a-slip__k">
              <span>{CAT_LABEL[sel.category] ?? sel.category} · {sel.words} words {sel.hasDemo ? "· demo" : ""}{sel.hasReferences ? " · references" : ""}</span>
              <button
                onClick={() => { setSel(null); play("close"); }}
                aria-label="Close slip"
                style={{ color: "var(--a-faint)" }}
              >
                <X size={12} />
              </button>
            </div>
            <h2 className="a-slip__t">{sel.title}</h2>
            <p className="a-slip__d">{sel.description}</p>
            <div className="a-slip__foot">
              <span className="a-tag a-tag--ink">{sel.path}</span>
              {SKILL_USAGE[sel.name]?.map((t) => (
                <span key={t} className="a-tag a-tag--ox">
                  wired · {toolById(t).name}
                </span>
              ))}
              {!SKILL_USAGE[sel.name] && <span className="a-tag">available · not yet wired</span>}
              {sel.hasDemo && <span className="a-tag">has demo</span>}
            </div>
          </article>
        )}

        <div className="a-note">
          showing {Math.min(limit, filtered.length)} of {filtered.length}
          {cat ? ` · ${CAT_LABEL[cat] ?? cat}` : ""} · generated by scripts/build-skill-index.mjs
        </div>

        <div className="a-cols">
          {filtered.slice(0, limit).map((s, i) => {
            const used = SKILL_USAGE[s.name];
            return (
              <button
                key={s.id}
                className="a-card"
                onClick={() => { setSel(s); play("click"); push(`${s.name} · ${s.words} words`, "#8c2f24"); }}
                onMouseEnter={() => play("hover")}
              >
                <span className="a-card__n">{String(i + 1).padStart(3, "0")}</span>
                <span className="a-card__t">{s.title}</span>
                <span className="a-card__d">{s.description}</span>
                <span className="a-card__f">
                  <span className="a-card__cat">{CAT_LABEL[s.category] ?? s.category}</span>
                  {s.hasDemo && <span className="a-card__demo">demo</span>}
                  {used && <span className="a-card__used">{used.map((u) => toolById(u).name).join(" + ")}</span>}
                </span>
              </button>
            );
          })}
        </div>

        {limit < filtered.length && (
          <div className="a-more">
            <button
              className="a-btn"
              onClick={() => { setLimit((l) => l + 48); play("tick"); }}
              onMouseEnter={() => play("hover")}
            >
              pull {Math.min(48, filtered.length - limit)} more cards
            </button>
          </div>
        )}

        <div className="a-note">
          a skill becomes a tool in five steps — <b>frontmatter</b> becomes the routing description,{" "}
          <b>input schema</b>, <b>output kind</b>, <b>renderer</b>, <b>trigger</b>. adding a tool is data, not architecture.
        </div>
      </div>
    </div>
  );
}
