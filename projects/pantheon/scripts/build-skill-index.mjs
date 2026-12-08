// Builds src/data/skills.json from every SKILL.md in the repository.
// The Atlas page is generated from this file, so the app ships the whole
// skill library of the repo instead of a hand-picked subset.
//
//   npm run skills
//
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = path.resolve(HERE, "..");
const REPO = path.resolve(PROJECT, "..", "..");
const OUT = path.join(PROJECT, "src", "data", "skills.json");

const ROOTS = [
  "agent-skills",
  "overall-looks-agent-skills",
  "awesome-motion-design-agent-skills-main",
  "videos-motions-transitions-captions-agent-skills",
];

const IDEAL = [
  "dont", "cannot", "can't", "wont", "won't", "shouldn't", "wouldn't",
];

function frontmatter(raw) {
  const m = raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/);
  return m ? m[1] : "";
}

function field(fm, key) {
  const re = new RegExp(`^${key}:\\s*([\\s\\S]*?)(?=\\n[a-zA-Z_-]+:|$)`, "m");
  const m = fm.match(re);
  if (!m) return "";
  return m[1]
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function categoryFor(parts) {
  if (parts[0] === "agent-skills" && parts.length > 2) return parts[1];
  if (parts[0] === "overall-looks-agent-skills") return "overall-looks";
  if (parts[0] === "awesome-motion-design-agent-skills-main") return "motion-direction";
  if (parts[0] === "videos-motions-transitions-captions-agent-skills") return "remocn";
  return parts[0];
}

function humanize(slug) {
  return slug
    .split("-")
    .map((w) => (IDEAL.includes(w) ? w : w[0].toUpperCase() + w.slice(1)))
    .join(" ");
}

const skills = [];
const seen = new Set();

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git" || entry.name === "dist") continue;
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(abs);
      continue;
    }
    if (entry.name !== "SKILL.md") continue;

    const raw = fs.readFileSync(abs, "utf8");
    const fm = frontmatter(raw);
    const rel = path.relative(REPO, abs).split(path.sep).join("/");
    if (seen.has(rel)) continue;
    seen.add(rel);

    const parts = rel.split("/");
    const dirname = parts[parts.length - 2];
    const description = field(fm, "description");
    const name = field(fm, "name") || dirname;

    // Rough body size gives the Atlas a "weight" signal (how detailed a skill is).
    const body = raw.replace(/^---[\s\S]*?---/, "");
    const words = body.split(/\s+/).filter(Boolean).length;

    skills.push({
      id: rel.replace(/\/SKILL\.md$/, ""),
      name,
      title: humanize(name),
      description: description || `Procedural skill folder: ${dirname}.`,
      category: categoryFor(parts),
      path: rel,
      folder: path.dirname(rel),
      words,
      hasDemo: fs.existsSync(path.join(path.dirname(abs), "demo")),
      hasReferences: fs.existsSync(path.join(path.dirname(abs), "REFERENCES.md")),
    });
  }
}

for (const root of ROOTS) {
  const abs = path.join(REPO, root);
  if (fs.existsSync(abs)) walk(abs);
}

skills.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(skills, null, 0) + "\n");

const byCat = skills.reduce((acc, s) => ((acc[s.category] = (acc[s.category] || 0) + 1), acc), {});
console.log(`[skills] ${skills.length} skills → ${path.relative(PROJECT, OUT)}`);
console.log("[skills]", byCat);
