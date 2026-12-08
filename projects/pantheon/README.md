# Pantheon — frontend

The operating shell for the personal intelligence OS: **Scout**, **Quill**, **Forge**, **Kronos**,
**Study Desk**, plus **Atlas**, which indexes every skill in this repository.

This folder is the frontend only. All tool behaviour is mocked against the exact record shapes the
backend will use (`src/data/mock.ts`), so wiring the real API is a matter of replacing the data
source — not redesigning the screens.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck + production build
npm run skills   # regenerate src/data/skills.json from every SKILL.md in the repo
```

---

## Routes

| Route | Surface | What it does |
| --- | --- | --- |
| `/` | Home · *Now* | Time-aware workspace: plan vs actual, inbox, artifact feed, live constellation, quick capture, tool index |
| `/scout` | Research console | Run trace, synthesised answer, per-claim verdicts with confidence, archived sources, fact-check, debate builder |
| `/quill` | Writing desk | Style packs, document editor, diff view, readability metrics, locked facts, dictation |
| `/forge` | Artifact renderer | Input artifact → `deck.spec` → pptx / pdf / docx / xlsx / image previews |
| `/kronos` | Time layer | Day timeline, open tasks, close-out, weekly plan-vs-actual, patterns |
| `/study` | Study Desk | Keyword ticker, board photos, recall memo, anchored note, grounding meter, cards, exam sheet |
| `/atlas` | Skill library | All 308 `SKILL.md` files, searchable, with which tools each one is wired into |

Global: `⌘K` / `Ctrl+K` command palette, sound toggle, ambient bed.

---

## What carries the design

The UI is composed from techniques in this repo rather than invented from scratch:

| Skill | Where it shows up |
| --- | --- |
| `dark-glass-clean-layout` | Frosted shells, 1px gradient rims, thin rails, corner markers, mono micro-labels |
| `technical-wireframe-info-layout` | Three.js wireframe core, projected tool labels, analytical slow rotation, sparse diagnostics |
| `dither-background` | Canvas Bayer-4×4 dither field behind everything |
| `neoclassical-ledger-ui` | Warm ink palette, brass accent, serif editorials, ledger mono for metadata |
| `moss-glass-controls` | Conic rim that only travels on hover/focus, 85 ms press, real anchors for navigation |
| `ambient-section-particles` | Bounded atmosphere, pauses when offscreen, reduced-motion fallback |
| `number-details` | 01 / 02 / 03 gutter markers |
| `thinking-orbs` | Six-state dot orb (`working`, `searching`, `solving`, `listening`, `composing`, `shaping`) |
| `deep-research`, `audit-verify-explain-grade-5` | Scout's claim/verdict/confidence model and citation policy |
| `copywriting-tone-of-voice-creator`, `humanizer-*` | Quill's style packs |
| `training-report`, `html-demo` | Forge's document specs |
| `workflow-score-to-target`, `scroll-progress-timeline` | Kronos' measurement language |

Everything else lives in Atlas and is one search away.

---

## Structure

```
src/
  audio/SoundEngine.ts     Web Audio synth — 11 voices + ambient drone, zero audio files
  components/              Shell, rail, topbar, palette, orb, dither field, constellation, bits
  data/mock.ts             Artifact / claim / source / event / task / note / card shapes
  data/skills.json         Generated index of every SKILL.md in the repo (308)
  hooks/                   Sound + toast providers
  pages/                   Seven route surfaces
  styles/tokens.css        Palette, type, geometry, motion tokens
  styles/app.css           Layout system + components
scripts/
  build-skill-index.mjs    SKILL.md frontmatter → src/data/skills.json
  smoke.tsx                SSR-renders every route (catches render-time crashes)
```

---

## Design decisions the frontend already encodes

1. **Artifacts, not conversations.** Every list row is an artifact with a `kind`, a `status` and a
   `derivedFrom` pointer. TransferBar is the `POST /artifacts/:id/derive` gesture.
2. **Provenance is visible.** Claims carry verdicts, confidence and numbered sources; note lines carry
   anchors (`S1`, `P3`, `INF`) and inferences are marked rather than hidden.
3. **Spec → renderer.** Forge never previews "model output"; it previews a validated spec and names
   the library that will write the bytes.
4. **Deterministic where it matters.** Numbers on screen (plan fidelity, anchor counts, spec
   validity) are presented as computed, not generated.
5. **Sound is procedural.** No audio assets, no autoplay violations — the context unlocks on the
   first gesture and every voice is synthesised.
6. **Motion is disclosed.** Every animation has a `prefers-reduced-motion` fallback, and the rail,
   palette and cards are keyboard reachable.

---

## Still mocked

- No API, auth, database or model calls. Data is static and deterministic.
- Ask/answer routing is keyword-matched in the command palette; the real version is a classifier
  over the tool registry.
- PDF/pptx/docx/xlsx previews are visual mocks; the renderers land with the backend.
