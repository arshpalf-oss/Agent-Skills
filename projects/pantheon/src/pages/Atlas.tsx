import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { SKILL_USAGE, toolById } from "../data/mock";
import skillsRaw from "../data/skills.json";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";
import { SplitText } from "../components/SplitText";
import { useReveal } from "../motion/useReveal";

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

const label = (c: string) => CAT_LABEL[c] ?? c;

export function Atlas() {
  const { play, portal } = useSound();
  const { push } = useToasts();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const [limit, setLimit] = useState(40);
  const [pinned, setPinned] = useState<Skill>(SKILLS[0]);
  const [hovered, setHovered] = useState<Skill | null>(null);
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

  /* the slip always shows something: what you are hovering, else what you pinned */
  const slip: Skill = hovered ?? pinned;

  return (
    <div className="a-page">
      <header className="a-bar">
        <span className="a-bar__l">Atlas · the index</span>
        <span className="a-bar__m">every SKILL.md in this repository</span>
        <span className="a-bar__r">built by scripts/build-skill-index.mjs</span>
      </header>

      <section className="a-mast">
        <div className="a-mast__l">
          <h1 className="a-title">
            {SKILLS.length} entries,{" "}
            <em><SplitText text="none wasted" stagger={0.05} delay={0.1} /></em>.
          </h1>
          <p className="a-dek">
            A technique earns its place by being readable in one sitting and usable without a
            rewrite. {wired} of these are wired into the six rooms; {demos} ship a live demo;
            the rest are one selection away from becoming a tool.
          </p>
        </div>

        <dl className="a-counts">
          <div><dt>wired into tools</dt><dd>{wired}</dd></div>
          <div><dt>with live demos</dt><dd>{demos}</dd></div>
          <div><dt>classifications</dt><dd>{cats.length}</dd></div>
        </dl>
      </section>

      {/* the classifications are the filter, not a marquee */}
      <nav className="a-cats" aria-label="Classifications">
        <button className={`a-cat ${cat === null ? "is-on" : ""}`} onClick={() => { setCat(null); play("tick"); }}>
          all<span>{SKILLS.length}</span>
        </button>
        {cats.map(([c, n]) => (
          <button
            key={c}
            className={`a-cat ${cat === c ? "is-on" : ""}`}
            onClick={() => { setCat(c === cat ? null : c); setLimit(40); play("tick"); }}
          >
            {label(c)}<span>{n}</span>
          </button>
        ))}
      </nav>

      <div className="a-body">
        <div className="a-listcol">
          <div className="a-search">
            <Search size={14} />
            <input
              value={q}
              onChange={(e) => { setQ(e.target.value); setLimit(40); if (e.target.value.length % 3 === 0) play("type"); }}
              placeholder="search by name, title or description — cloth, gaussian, spaced…"
              aria-label="Search the index"
            />
            <span className="a-search__n">
              {Math.min(limit, filtered.length)} / {filtered.length}
            </span>
          </div>

          <ol className="a-list" data-rv>
            {filtered.slice(0, limit).map((s, i) => {
              const used = SKILL_USAGE[s.name];
              const isPinned = pinned?.id === s.id;
              return (
                <li key={s.id}>
                  <button
                    className={`a-row ${isPinned ? "is-pinned" : ""}`}
                    onClick={() => { setPinned(s); play("click"); push(`${s.name} · ${s.words} words`, "#e8dcc2"); }}
                    onMouseEnter={() => { setHovered(s); play("hover"); }}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() => setHovered(s)}
                    onBlur={() => setHovered(null)}
                  >
                    <span className="a-row__n">{String(i + 1).padStart(3, "0")}</span>
                    <span className="a-row__t">{s.title}</span>
                    <span className="a-row__c">{label(s.category)}</span>
                    <span className="a-row__w">{s.words}</span>
                    <span className="a-row__f">
                      {s.hasDemo ? <i className="is-demo" title="has a live demo">demo</i> : null}
                      {s.hasReferences ? <i title="ships references">ref</i> : null}
                      {used ? <i className="is-wired">{used.map((u) => toolById(u).name).join(" · ")}</i> : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          {limit < filtered.length && (
            <button
              className="a-more"
              onClick={() => { setLimit((l) => l + 48); play("tick"); }}
              onMouseEnter={() => play("hover")}
            >
              pull {Math.min(48, filtered.length - limit)} more entries
            </button>
          )}
        </div>

        {/* the slip: hover to preview, click to keep */}
        <aside className="a-slipcol">
          <article className="a-slip" aria-live="polite">
            <div className="a-slip__meta">
              <span>{label(slip.category)}</span>
              <span>{slip.words} words</span>
              <span>{slip.hasDemo ? "demo" : "no demo"}</span>
              <span>{slip.hasReferences ? "references" : "no references"}</span>
            </div>
            <h2 className="a-slip__t">{slip.title}</h2>
            <p className="a-slip__d">{slip.description}</p>
            <dl className="a-slip__kv">
              <div><dt>path</dt><dd>{slip.path}</dd></div>
              <div><dt>folder</dt><dd>{slip.folder}</dd></div>
            </dl>
            <div className="a-slip__wired">
              {SKILL_USAGE[slip.name] ? (
                SKILL_USAGE[slip.name]!.map((t) => (
                  <span key={t} className="a-tag is-wired">wired · {toolById(t).name}</span>
                ))
              ) : (
                <span className="a-tag">available · not yet wired into a room</span>
              )}
            </div>
            <div className="a-slip__acts">
              <button
                className="a-act"
                onClick={() => { portal(0.6); push(`opening ${slip.name}`, "#e8dcc2"); }}
                onMouseEnter={() => play("hover")}
              >
                open the SKILL.md
              </button>
              <span className="a-slip__hint">{hovered ? "previewing" : "pinned"}</span>
            </div>
          </article>
        </aside>
      </div>

      <footer className="a-foot">
        <span>
          a skill becomes a tool in five steps — <b>frontmatter</b> becomes the routing description,
          then <b>input schema</b>, <b>output kind</b>, <b>renderer</b>, <b>trigger</b>. adding a tool
          is data, not architecture.
        </span>
      </footer>
    </div>
  );
}
