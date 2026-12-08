import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Download,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Layers3,
  Play,
  Presentation,
} from "lucide-react";
import { Chip, Divider, Micro, Panel } from "../components/Bits";
import { OrbStatus } from "../components/Orb";
import { TransferBar } from "../components/TransferBar";
import { FORGE_SLIDES, FORGE_SOURCE, FORGE_SPEC } from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";

type Render = "pptx" | "pdf" | "docx" | "xlsx" | "image";

const RENDERS: { id: Render; label: string; icon: typeof Presentation; lib: string }[] = [
  { id: "pptx", label: "Deck", icon: Presentation, lib: "pptxgenjs" },
  { id: "pdf", label: "PDF", icon: FileText, lib: "playwright print" },
  { id: "docx", label: "Doc", icon: FileText, lib: "docx" },
  { id: "xlsx", label: "Sheet", icon: FileSpreadsheet, lib: "exceljs" },
  { id: "image", label: "Image", icon: ImageIcon, lib: "chart → svg" },
];

const SHEET = [
  ["Metric", "Tier-1", "Tier-2", "Δ"],
  ["Orders / store / day", "1,340", "890", "-34%"],
  ["Contribution / order", "₹28", "₹21", "-25%"],
  ["Delivery cost / order", "₹24", "₹31", "+29%"],
  ["Basket value", "₹540", "₹443", "-18%"],
  ["Rent / sq ft", "₹118", "₹72", "-39%"],
  ["Breakeven density", "1,180", "1,260", "+7%"],
];

export function Forge() {
  const { play } = useSound();
  const { push } = useToasts();
  const [render, setRender] = useState<Render>("pptx");
  const [rendering, setRendering] = useState(false);
  const [done, setDone] = useState(true);

  const run = () => {
    setRendering(true);
    setDone(false);
    play("whoosh");
    window.setTimeout(() => {
      setRendering(false);
      setDone(true);
      play("success");
      push(`${render === "pptx" ? "11 slides" : "artifact"} rendered · deterministic`, "#ff7a5c");
    }, 1000);
  };

  return (
    <div className="page" data-tool="forge">
      <div className="page-head">
        <div className="page-head__l">
          <div className="kicker">
            <span className="kicker__dot" />
            Forge · artifact renderer · 5 formats
          </div>
          <h1 className="page-title">
            The model writes a <em>spec</em>. The renderer writes the bytes.
          </h1>
          <p className="page-sub">
            Decks, documents, sheets, PDFs and images all come from a schema-checked document spec and
            a real library — never from a model typing XML. That is what makes the output repeatable,
            brand-consistent and testable against golden files.
          </p>
        </div>
        <div className="row gap-8">
          <Chip tone="accent" accent="#ff7a5c">golden tests: 14</Chip>
          <Chip tone="ok">spec valid</Chip>
        </div>
      </div>

      {/* pipeline */}
      <Panel style={{ marginBottom: 18 }}>
        <div className="row gap-10 wrap" style={{ fontSize: 12 }}>
          {[
            ["debate.brief", "#7fe3ff", "a4"],
            ["mapping", "var(--ink-faint)", "fields"],
            ["deck.spec", "#ffb86b", "json"],
            [RENDERS.find((r) => r.id === render)!.lib, "#ff7a5c", "renderer"],
            [`.${render === "image" ? "png" : render}`, "var(--ink-2)", "output"],
          ].map(([label, color, meta], i, arr) => (
            <span key={label} className="row gap-10">
              <span
                className="row gap-6"
                style={{
                  padding: "5px 10px",
                  borderRadius: 7,
                  border: "1px solid var(--line-2)",
                  background: "rgba(244,241,234,0.03)",
                }}
              >
                <span className="dot" style={{ color: color as string }} />
                <span style={{ fontFamily: "var(--mono)", fontSize: 10.5, color: color as string }}>
                  {label}
                </span>
                <span className="micro" style={{ fontSize: 7.5 }}>{meta}</span>
              </span>
              {i < arr.length - 1 && <ArrowRight size={12} style={{ color: "var(--ink-ghost)" }} />}
            </span>
          ))}
          <span className="right">
            <OrbStatus
              state={rendering ? "working" : "composing"}
              text={rendering ? "rendering" : done ? "byte-identical on re-run" : "queued"}
            />
          </span>
        </div>
      </Panel>

      <div className="forge-grid">
        <div className="col gap-18" style={{ gap: 18 }}>
          <Panel head="Input artifact">
            <div className="row gap-10">
              <span className="artifact-row__glyph" style={{ ["--glyph" as string]: "#7fe3ff" }}>
                <Layers3 size={14} />
              </span>
              <span className="col gap-2" style={{ minWidth: 0 }}>
                <span style={{ fontSize: 12.5 }}>{FORGE_SOURCE.title}</span>
                <span className="micro" style={{ fontSize: 8 }}>{FORGE_SOURCE.id} · scout</span>
              </span>
            </div>
            <Divider label="provenance chain" />
            <div className="col gap-6">
              {[
                ["a1", "research.answer", "#7fe3ff"],
                ["a4", "debate.brief", "#7fe3ff"],
                ["deck.spec", "draft", "#ff7a5c"],
              ].map(([id, kind, color], i) => (
                <div key={id} className="row gap-8" style={{ paddingLeft: i * 10 }}>
                  <span style={{ color: "var(--ink-ghost)", fontSize: 10 }}>↳</span>
                  <span className="micro" style={{ color: color as string, fontSize: 8.5 }}>
                    {id}
                  </span>
                  <span className="micro" style={{ fontSize: 8 }}>{kind}</span>
                </div>
              ))}
            </div>
            <p style={{ fontSize: 10.5, color: "var(--ink-ghost)", marginTop: 12, lineHeight: 1.5 }}>
              Every bullet keeps a pointer back to a claim and a source, so a slide can be audited.
            </p>
          </Panel>

          <Panel head="deck.spec" right={<Chip>schema ✓</Chip>}>
            <div className="spec">
              <div><span className="c">{"{"}</span></div>
              {FORGE_SPEC.map(([k, v]) => (
                <div key={k as string} style={{ paddingLeft: 12 }}>
                  <span className="k">"{k}"</span>
                  <span className="c">: </span>
                  {Array.isArray(v) ? (
                    <>
                      <span className="c">[</span>
                      {(v as string[]).map((item, i) => (
                        <div key={item} style={{ paddingLeft: 14 }}>
                          <span className="s">"{item}"</span>
                          {i < (v as string[]).length - 1 && <span className="c">,</span>}
                        </div>
                      ))}
                      <span className="c">]</span>
                    </>
                  ) : (
                    <>
                      <span className={/^\d+$/.test(v as string) ? "n" : "s"}>
                        {/^\d+$/.test(v as string) ? v : `"${v}"`}
                      </span>
                      <span className="c">,</span>
                    </>
                  )}
                </div>
              ))}
              <div><span className="c">{"}"}</span></div>
            </div>
          </Panel>
        </div>

        <div className="col gap-18" style={{ gap: 18 }}>
          <Panel
            flush
            head={
              <span className="row gap-10">
                Preview
                <span className="micro" style={{ color: "var(--ink-ghost)" }}>
                  spec → renderer → bytes
                </span>
              </span>
            }
            right={
              <div className="row gap-6">
                <div className="seg">
                  {RENDERS.map((r) => {
                    const Icon = r.icon;
                    return (
                      <button
                        key={r.id}
                        className={`seg__btn ${render === r.id ? "is-on" : ""}`}
                        onClick={() => {
                          setRender(r.id);
                          setDone(false);
                          play("tick");
                        }}
                        aria-pressed={render === r.id}
                        title={r.lib}
                      >
                        <span className="row gap-4">
                          <Icon size={10} /> {r.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <button
                  className="btn btn--sm btn--accent"
                  style={{ ["--accent" as string]: "#ff7a5c" }}
                  onClick={run}
                >
                  {rendering ? <OrbStatus state="working" text="" /> : <Play size={11} />}
                  {rendering ? "" : "Render"}
                </button>
              </div>
            }
          >
            <div style={{ padding: 18 }}>
              {render === "pptx" && (
                <div className="slide-grid">
                  {FORGE_SLIDES.map((s, i) => (
                    <motion.div
                      key={s.t}
                      className="slide"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: done ? 1 : 0.35, y: 0 }}
                      transition={{ delay: i * 0.02, duration: 0.25 }}
                      onMouseEnter={() => play("hover")}
                    >
                      {s.bar && <span className="slide__bar" />}
                      <span className="slide__t">{s.t}</span>
                      <span className="slide__l">{s.l}</span>
                      <span className="slide__no">{String(i + 1).padStart(2, "0")}</span>
                    </motion.div>
                  ))}
                </div>
              )}

              {render === "pdf" && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  {[0, 1].map((p) => (
                    <div key={p} className="doc-mock">
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 7, letterSpacing: "0.12em", textTransform: "uppercase", opacity: 0.6 }}>
                        <span>Pantheon · Debate brief</span>
                        <span>p. {p + 1} / 4</span>
                      </div>
                      <div style={{ fontSize: 15, marginTop: 10, fontWeight: 600 }}>
                        {p === 0 ? "Dark stores are the future of Indian retail" : "Where the thesis breaks"}
                      </div>
                      <div style={{ height: 1, background: "rgba(44,36,27,0.2)", margin: "8px 0" }} />
                      {(p === 0
                        ? [
                            "Density, not discounting, decides whether the model pays back.",
                            "Operators cite 1,100–1,300 orders per store per day as the threshold [3].",
                            "Contribution per order runs ₹18–24 before delivery cost [2, 5].",
                            "No listed player discloses Tier-2 unit economics [1, 6].",
                          ]
                        : [
                            "Tier-2 baskets sit 18% below metro, raising the density required.",
                            "Rent is 39% cheaper, but rider utilisation is the binding constraint.",
                            "Optimists forecast breakeven two quarters earlier; the note is unaudited [4].",
                            "What would change the conclusion: store-level disclosure, two quarters.",
                          ]
                      ).map((line) => (
                        <p key={line} style={{ marginTop: 7, opacity: 0.85 }}>
                          — {line}
                        </p>
                      ))}
                      <div style={{ marginTop: 14, fontSize: 7.5, opacity: 0.55 }}>
                        Anchors: a1#c1–c4 · a4#for2–4
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {render === "docx" && (
                <div className="doc-mock" style={{ maxWidth: 620, margin: "0 auto" }}>
                  <div style={{ fontSize: 7, letterSpacing: "0.16em", textTransform: "uppercase", opacity: 0.55 }}>
                    BBA-301 · Marketing Management · Assignment
                  </div>
                  <div style={{ fontSize: 17, marginTop: 6, fontWeight: 600 }}>
                    Quick-commerce in Tier-2 India: growth or subsidy?
                  </div>
                  <div style={{ fontSize: 8.5, opacity: 0.6, marginTop: 2 }}>
                    Aarav Mehta · 08 Dec 2026 · APA 7
                  </div>
                  <div style={{ height: 1, background: "rgba(44,36,27,0.2)", margin: "10px 0" }} />
                  {[
                    ["1. Introduction", "The quick-commerce channel has grown fastest where store density is lowest."],
                    ["2. Unit economics", "Contribution per order (₹18–24) sits below delivery cost (₹26–34) at current basket sizes."],
                    ["3. Method", "Store-level data is not disclosed; estimates are triangulated from two filings and one broker note."],
                    ["4. Findings", "Density of 1,100–1,300 orders per store per day is the recurring threshold in interviews."],
                    ["5. Conclusion", "The model is unproven in Tier-2, not disproven."],
                  ].map(([h, b]) => (
                    <div key={h} style={{ marginTop: 9 }}>
                      <div style={{ fontWeight: 600 }}>{h}</div>
                      <div style={{ opacity: 0.8 }}>{b}</div>
                    </div>
                  ))}
                  <div style={{ marginTop: 12, fontSize: 7.5, opacity: 0.5 }}>
                    Styles: Heading 2 · Body · Caption — inherited from template "ledger-academic"
                  </div>
                </div>
              )}

              {render === "xlsx" && (
                <div className="sheet-mock">
                  <div className="row between" style={{ padding: "7px 9px", borderBottom: "1px solid rgba(140,233,154,0.15)" }}>
                    <span style={{ color: "#b9d6be" }}>unit-economics.xlsx</span>
                    <span style={{ color: "#5f7d64" }}>Sheet1 · formulas live</span>
                  </div>
                  <table>
                    <thead>
                      <tr>
                        {SHEET[0].map((h) => (
                          <th key={h}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {SHEET.slice(1).map((row) => (
                        <tr key={row[0]}>
                          {row.map((c, i) => (
                            <td key={i} style={{ color: i === 3 ? (c.startsWith("-") ? "#ff8b7a" : "#8ce99a") : undefined }}>
                              {c}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div style={{ padding: "6px 9px", color: "#5f7d64", fontSize: 8.5 }}>
                    A7: =ROUND(C2/CNET_DENSITY,0) · validated, no model-authored formulas
                  </div>
                </div>
              )}

              {render === "image" && (
                <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 14 }}>
                  <div
                    style={{
                      aspectRatio: "16/10",
                      borderRadius: 10,
                      border: "1px solid var(--line-2)",
                      background:
                        "radial-gradient(120% 120% at 20% 10%, rgba(255,122,92,0.5), transparent 55%), radial-gradient(90% 90% at 80% 80%, rgba(127,227,255,0.32), transparent 60%), linear-gradient(160deg,#12100f,#07070a)",
                      position: "relative",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        backgroundImage:
                          "repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0 1px, transparent 1px 4px)",
                        opacity: 0.5,
                      }}
                    />
                    <div style={{ position: "absolute", left: 18, bottom: 16 }}>
                      <div className="micro" style={{ color: "rgba(255,255,255,0.6)" }}>
                        01 · cover
                      </div>
                      <div className="serif" style={{ fontSize: 22, color: "#fff", lineHeight: 1.05 }}>
                        Density decides,
                        <br />
                        not discounting.
                      </div>
                    </div>
                  </div>
                  <div className="col gap-10">
                    <Micro>chart · spec → svg</Micro>
                    <div className="row gap-4" style={{ alignItems: "flex-end", height: 80 }}>
                      {[64, 88, 52, 96, 71, 84].map((h, i) => (
                        <div
                          key={i}
                          style={{
                            flex: 1,
                            height: `${h}%`,
                            background: i % 2 ? "rgba(255,122,92,0.7)" : "rgba(127,227,255,0.55)",
                            borderRadius: "2px 2px 0 0",
                          }}
                        />
                      ))}
                    </div>
                    <Micro>Orders per store per day</Micro>
                    <div style={{ fontSize: 10.5, color: "var(--ink-faint)", lineHeight: 1.5 }}>
                      Bar heights come from the sheet, not from the model — the axis cannot lie.
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div
              className="row between wrap"
              style={{ padding: "11px 18px", borderTop: "1px solid var(--line)", gap: 10 }}
            >
              <span className="row gap-8">
                <Chip tone="ok">
                  <Check size={9} /> schema valid
                </Chip>
                <Chip>deterministic</Chip>
                <Micro>render 41ms · 0 model calls</Micro>
              </span>
              <span className="row gap-6">
                <button
                  className="btn btn--sm"
                  onClick={() => {
                    play("success");
                    push(`Exported · debate-seminar.${render === "image" ? "png" : render}`, "#ff7a5c");
                  }}
                >
                  <Download size={12} /> Export
                </button>
                <button className="btn btn--sm btn--ghost" onClick={() => play("tick")}>
                  Edit spec
                </button>
              </span>
            </div>
          </Panel>

          <TransferBar
            context="deck.spec"
            targets={["quill", "kronos", "scout"]}
            label="Send output to"
          />
        </div>
      </div>
    </div>
  );
}
