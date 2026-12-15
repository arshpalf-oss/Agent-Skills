// Windows and macOS ignore letter case in file names, so Flow.tsx and flow.ts collide there even though Linux keeps both.
import { readdirSync } from "node:fs";
import { join } from "node:path";
const seen = new Map(); let bad = 0;
const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) {
  const p = join(dir, e.name);
  if (e.isDirectory()) { walk(p); continue; }
  const key = p.toLowerCase().replace(/\.(tsx?|jsx?|css)$/, "");
  if (seen.has(key)) { bad++; console.error(`Name clash: ${seen.get(key)}  <->  ${p}`); } else seen.set(key, p);
} };
walk("src");
if (bad) { console.error("Rename one of each pair (Windows treats them as the same module)."); process.exit(1); }
