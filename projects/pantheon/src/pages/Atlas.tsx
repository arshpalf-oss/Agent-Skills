import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Search, Sparkles, X } from "lucide-react";
import { Chip, Micro, Panel } from "../components/Bits";
import { SKILL_USAGE, TOOLS, toolById } from "../data/mock";
import skillsRaw from "../data/skills.json";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";
import { TOOL_ICONS } from "../components/icons";

type Skill = {
  id: string;
  name: string;
  title: string;
  description: string;
  category: string;
  path: string;
  folder: string;
  words: number;
  hasDemo: boolean;
  hasReferences: boolean;
};

const SKILLS = skillsRaw as unknown as Skill[];

const CAT_LABEL: Record<string, string> = {
  "web-design": "Web design",
  "game-development": "Game dev",
  "3d": "3D",
  codex: "Codex",
  illustration: "Illustration",
  "video-editing": "Video",
  "procedural-film": "Film",
  "game-combat": "Combat",
  ui: "UI",
  media: "Media",
  "overall-looks": "Craft",
  "motion-direction": "Motion",
  remocn: "Remotion",
  workflow: "Workflow",
  "mac-development": "Mac",
};

export function Atlas() {
  const { play } = useSound();
  const { push } = useToasts();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const [limit, setLimit] = useState(36);
  const [selected, setSelected] = useState<Skill | null>(null);

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    SKILLS.forEach((s) => map.set(s.category, (map.get(s.category) ?? 0) + 1));
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return SKILLS.filter((s) => {
      if (cat && s.category !== cat) return false;
      if (!term) return true;
      return (
        s.name.includes(term) ||
        s.title.toLowerCase().includes(term) ||
        s.description.toLowerCase().includes(term)
      );
    });
  }, [q, cat]);

  const wired = Object.keys(SKILL_USAGE).length;
  const withDemo = SKILLS.filter((s) => s.hasDemo).length;

  return (
    <div className="page" data-tool="atlas">
      <div className="page-head">
        <div className="page-head__l">
          <div className="kicker">
            <span className="kicker__dot" />
            Atlas · generated from every SKILL.md in this repository
          </div>
          <h1 className="page-title">
            {SKILLS.length} skills, <em>none wasted</em>.
          </h1>
          <p className="page-sub">
            The Atlas is built by <span className="mono">scripts/build-skill-index.mjs</span>, which
            walks the repo, parses every frontmatter block and ships the library as app data. Tools
            declare which skills they are wired to; the rest remain one search away — the routing
            table for everything Pantheon can build next.
          </p>
        </div>
        <div className="row gap-8">
          <Chip tone="accent" accent="#d8b878">{wired} wired into tools</Chip>
          <Chip tone="ok">{withDemo} with live demos</Chip>
        </div>
      </div>

      <div className="atlas-bar">
        <div className="atlas-search">
          <Search size={14} />
          <input
            className="input"
            placeholder="Search 308 skills — “ink”, “gaussian”, “lens”, “spaced”…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              if (e.target.value.length % 3 === 0) play("type");
              setLimit(36);
            }}
            aria-label="Search skills"
          />
        </div>
        <button
          className={`cat-pill ${cat === null ? "is-on" : ""}`}
          onClick={() => {
            setCat(null);
            play("tick");
          }}
        >
          All <span>{SKILLS.length}</span>
        </button>
        {categories.map(([c, n]) => (
          <button
            key={c}
            className={`cat-pill ${cat === c ? "is-on" : ""}`}
            onClick={() => {
              setCat(c === cat ? null : c);
              play("tick");
              setLimit(36);
            }}
          >
            {CAT_LABEL[c] ?? c} <span>{n}</span>
          </button>
        ))}
      </div>

      {selected && (
        <Panel style={{ marginBottom: 16 }} className="corners">
          <i aria-hidden="true"><i /><i /><i /><i /></i>
          <div className="row between" style={{ alignItems: "flex-start", gap: 16 }}>
            <div style={{ minWidth: 0 }}>
              <div className="row gap-8 wrap">
                <span className="micro" style={{ color: "var(--brass)" }}>
                  {CAT_LABEL[selected.category] ?? selected.category}
                </span>
                <span className="micro" style={{ color: "var(--ink-ghost)" }}>
                  {selected.words} words {selected.hasDemo ? "· demo" : ""}{" "}
                  {selected.hasReferences ? "· references" : ""}
                </span>
              </div>
              <h2 className="serif" style={{ fontSize: 22, margin: "6px 0 8px", letterSpacing: "-0.01em" }}>
                {selected.title}
              </h2>
              <p style={{ fontSize: 12.5, color: "var(--ink-dim)", lineHeight: 1.65, maxWidth: "90ch" }}>
                {selected.description}
              </p>
              <div className="row gap-8 wrap" style={{ marginTop: 10 }}>
                <span className="micro" style={{ border: "1px solid var(--line)", borderRadius: 5, padding: "3px 7px", color: "var(--ink-2)" }}>
                  {selected.path}
                </span>
                {SKILL_USAGE[selected.name]?.map((t) => {
                  const tool = toolById(t);
                  const Icon = TOOL_ICONS[tool.glyph];
                  return (
                    <Chip key={t} accent={tool.accent}>
                      <Icon size={9} /> {tool.name}
                    </Chip>
                  );
                })}
                {!SKILL_USAGE[selected.name] && (
                  <span className="micro" style={{ color: "var(--ink-ghost)" }}>
                    available · not yet wired
                  </span>
                )}
              </div>
            </div>
            <button className="icon-btn" onClick={() => { setSelected(null); play("close"); }} aria-label="Close">
              <X size={14} />
            </button>
          </div>
        </Panel>
      )}

      <div className="row between" style={{ marginBottom: 10 }}>
        <Micro>
          showing {Math.min(limit, filtered.length)} of {filtered.length}
          {cat ? ` · ${CAT_LABEL[cat] ?? cat}` : ""}
        </Micro>
        <Micro>sorted by category, then name</Micro>
      </div>

      <div className="atlas-grid">
        {filtered.slice(0, limit).map((s, i) => {
          const used = SKILL_USAGE[s.name];
          return (
            <motion.button
              key={s.id}
              className="skill-card"
              onClick={() => {
                setSelected(s);
                play("open");
                push(`${s.name} · ${s.words} words`, "#d8b878");
              }}
              onMouseEnter={() => play("hover")}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(0.3, i * 0.006), duration: 0.28 }}
              style={{ ["--accent" as string]: used ? toolById(used[0]).accent : "var(--brass)" }}
            >
              <span className="skill-card__n">{String(i + 1).padStart(3, "0")}</span>
              <span className="skill-card__t">{s.title}</span>
              <span className="skill-card__d clamp-2">{s.description}</span>
              <span className="skill-card__foot">
                <span className="skill-card__cat">{CAT_LABEL[s.category] ?? s.category}</span>
                {s.hasDemo && <span className="micro" style={{ fontSize: 8, color: "var(--ok)" }}>demo</span>}
                {used && (
                  <span className="skill-card__used right">
                    wired · {used.map((u) => toolById(u).name).join(" + ")}
                  </span>
                )}
              </span>
            </motion.button>
          );
        })}
      </div>

      {limit < filtered.length && (
        <div className="row" style={{ justifyContent: "center", marginTop: 20 }}>
          <button
            className="btn btn--rim"
            style={{ ["--accent" as string]: "#d8b878" }}
            onClick={() => {
              setLimit((l) => l + 48);
              play("tick");
            }}
          >
            <Sparkles size={12} /> Load {Math.min(48, filtered.length - limit)} more
          </button>
        </div>
      )}

      <div style={{ marginTop: 26 }}>
        <Panel head="How a skill becomes a tool" right={<Micro>registry, not prompt</Micro>}>
          <div className="row gap-16 wrap" style={{ fontSize: 12, color: "var(--ink-dim)" }}>
            {[
              ["01", "frontmatter", "name + description become the tool's routing description"],
              ["02", "input schema", "what the tool accepts from the artifact spine"],
              ["03", "output kind", "note.spec · deck.spec · debate.brief · claim"],
              ["04", "renderer", "Forge turns the spec into bytes"],
              ["05", "trigger", "Kronos schedules it, or ⌘K calls it"],
            ].map(([n, h, d]) => (
              <div key={n} className="col gap-2" style={{ flex: "1 1 190px" }}>
                <div className="row gap-6">
                  <span className="num" style={{ fontSize: 9, color: "var(--brass)" }}>{n}</span>
                  <span style={{ color: "var(--ink)", fontSize: 12 }}>{h}</span>
                </div>
                <span style={{ fontSize: 11, color: "var(--ink-faint)", lineHeight: 1.5 }}>{d}</span>
              </div>
            ))}
          </div>
          <div className="row gap-6 wrap" style={{ marginTop: 14 }}>
            {TOOLS.map((t) => (
              <Chip key={t.id} accent={t.accent}>
                {t.name} · {t.skills.length}
              </Chip>
            ))}
          </div>
          <p className="micro" style={{ marginTop: 12, color: "var(--ink-ghost)" }}>
            Regenerate with <span className="mono" style={{ color: "var(--ink-2)" }}>npm run skills</span> — adding a tool is data, not architecture.
          </p>
        </Panel>
      </div>
    </div>
  );
}
