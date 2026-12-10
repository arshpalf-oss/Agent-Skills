# Pantheon

A personal intelligence OS for studies and personal life. Seven surfaces, six of which are
*complete environments* rather than screens: each has its own layout language, palette,
typeface, motion vocabulary and synthesised sound — and the only thing they share is the
artifact spine underneath.

Frontend only. Every tool runs on mocks shaped like the records the backend will store
(`src/data/mock.ts`), so wiring the API means swapping a data source, not redesigning a room.

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # typecheck + production build
npm run smoke     # SSR-render every route (catches render-time crashes)
npm run skills    # rebuild src/data/skills.json from every SKILL.md in this repo
```

---

## The seven surfaces

| Route | Room | World it is built from | Signature |
| --- | --- | --- | --- |
| `/` | **Observatory** | `dark-glass-clean-layout` · `technical-wireframe-info-layout` | A brass-on-black hub: one intent bar that routes a sentence to the right room, six portal tiles each rendered in the destination material, the inbox, the artifact spine, and the live orrery |
| `/scout` | **Signal room** | `technical-wireframe-info-layout` | A measuring instrument: hairline frame with corner ticks, exploded claim graph over `process_engine / meta_ref / sources` planes, scan sweep, claim register with confidence tickbars |
| `/quill` | **Paper room** | `neoclassical-ledger-ui` | Daylight, ink, ledger rules. Giant sans masthead with an italic serif accent, brass wax seal, Style packs 01–04, live diff, dictation waveform |
| `/forge` | **Foundry** | `documentary-brutalist-agency` | Cropped Bebas plates with hard ember shadows, inverse marquee, a 340 px spec bay printing `deck.spec` as JSON, a press that actually renders |
| `/kronos` | **Chronograph** | `glass-dark-mode-clock` | Violet glass night instrument. A 24-hour dial with dashed plan arc and solid actual arc, a 96-bar day barcode, close-out ritual, weekly read |
| `/study` | **Field guide** | `sylva-field-guide-layout` | Sage paper, diagonal rules, `✳` masthead. The capture plate is a specimen: keyword stamps, REC waveform, a note that rebuilds itself line by line, FSRS card |
| `/atlas` | **Index** | `book-serif-index` | A card catalogue. Cream punched-hole cards rotated on hover, oxblood detail slip, search and tabs over all 308 skills in this repo |

Nothing is shared between them beyond `src/styles/base.css`: the dock, the portal wipe, the
`⌘K` palette and toasts. Those are themed through per-world CSS variables
(`body[data-world="…"]`), so the chrome never flattens a world's identity.

---

## Cross-world motion

- **Portal** — changing route fires a full-screen wipe in the destination's colour, sigil and
  typeface (660 ms) before the new room paints.
- **Sound** — `src/audio/SoundEngine.ts` synthesises everything with Web Audio; there are zero
  audio files. Seven world banks: Scout's sonar pings, Quill's nib scratches and page turns,
  Forge's hammer/hydraulic/metal ring, Kronos' ticks and gong, Study's pencil and marimba,
  Atlas' card flips and rustle, the Observatory's airy bells. Hovering a portal tile on `/`
  speaks in the *target* world's voice (`sound.preview(world, voice)`).
- **Glass** — only Scout and Study Desk carry translucent surfaces: the sky ask pill, the paper ask band and the keyword stamp bar. Every other input in the app stays opaque, so glass reads as a material choice rather than a theme.
- **Transfer** — every room ends in `derive → <world>` ports that fire the transfer voice and a
  world-tinted toast. That is the `POST /artifacts/:id/derive` gesture made visible.

---

## Structure

```
src/
  App.tsx                  providers → Portal → routed room → Dock → ⌘K palette
  audio/SoundEngine.ts     7 worlds × 11 voices, per-world ambient beds, master compressor
  components/
    Portal.tsx             route-change wipe + body[data-world]
    Dock.tsx               7 world links, room tone, mute
    CommandPalette.tsx     7 world jumps + 5 intents, arrow/Enter/Escape
    Constellation.tsx      three.js orrery for the Observatory
  hooks/                   useSound (unlock + persisted mute), useToasts
  lib/worlds.ts            the world table: route, sigil, portal colour/ink/type, skills
  lib/proofField.ts        Scout's canvas field — bare log + moss crown, torus-free, seeded
  pages/                   Home, Scout, Quill, Forge, Kronos, Study, Atlas
  styles/base.css          the only shared sheet — dock, portal, palette, toast
  styles/worlds/*.css      one complete stylesheet per room
  data/mock.ts             the record shapes the backend will own
  data/skills.json         generated index of every SKILL.md (308)
scripts/
  build-skill-index.mjs    SKILL.md frontmatter → skills.json
  smoke.tsx                SSR-renders every route
  render-field.ts          renders the Scout proof field to a PNG (needs @napi-rs/canvas)
```

`tsc --noEmit` is clean and the build is warning-free.

---

## What the frontend already encodes

1. **Artifacts, not conversations.** Every row has a `kind`, a `status` and a `derivedFrom`
   pointer. A deck traces back to a claim; a claim traces back to a source.
2. **Provenance is visible.** Claims carry verdicts and confidence; note lines carry anchors
   (`S1`, `P3`, `INF`) and inferences are labelled instead of hidden.
3. **Spec → renderer.** Forge never previews "model output" — it validates a spec and names the
   library that writes the bytes.
4. **Deterministic where it matters.** Plan fidelity, anchor counts and spec validity read as
   computed values, not generated text.
5. **Events are immutable, tasks are a state machine.** Kronos owns the event log and the plan
   graph; the Study Desk owns content. FSRS cards feed Kronos slots; PDF is a Forge export.
6. **Motion is disclosed.** Every animation has a `prefers-reduced-motion` fallback; the dock,
   palette and all cards are keyboard reachable.

---

## Still mocked

- No API, auth, database or model calls. Data is static and deterministic.
- `⌘K` intent routing is keyword-matched; the real version is a classifier over the world table.
- pptx / pdf / docx / xlsx / image previews are visual mocks — the renderers land with the
  backend.
