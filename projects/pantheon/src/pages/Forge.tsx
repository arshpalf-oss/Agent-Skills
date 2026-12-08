import { useState } from "react";
import { ArrowUpRight, Download, Hammer } from "lucide-react";
import { FORGE_SLIDES, FORGE_SPEC } from "../data/mock";
import { useSound } from "../hooks/useSound";
import { useToasts } from "../hooks/useToasts";

type Render = "pptx" | "pdf" | "docx" | "xlsx" | "image";

const RENDERS: { id: Render; label: string; lib: string }[] = [
  { id: "pptx", label: "deck", lib: "pptxgenjs" },
  { id: "pdf", label: "pdf", lib: "playwright" },
  { id: "docx", label: "doc", lib: "docx" },
  { id: "xlsx", label: "sheet", lib: "exceljs" },
  { id: "image", label: "image", lib: "svg render" },
];

const SHEET = [
  ["metric", "tier-1", "tier-2", "delta"],
  ["orders / store / day", "1,340", "890", "-34%"],
  ["contribution / order", "₹28", "₹21", "-25%"],
  ["delivery / order", "₹24", "₹31", "+29%"],
  ["basket value", "₹540", "₹443", "-18%"],
  ["rent / sq ft", "₹118", "₹72", "-39%"],
  ["breakeven density", "1,180", "1,260", "+7%"],
];

const DOC_SECTIONS: [string, string][] = [
  ["1. Introduction", "The quick-commerce channel has grown fastest where store density is lowest."],
  ["2. Unit economics", "Contribution per order (₹18–24) sits below delivery cost (₹26–34) at current basket sizes."],
  ["3. Method", "Store-level data is not disclosed; estimates are triangulated from two filings and one broker note."],
  ["4. Findings", "Density of 1,100–1,300 orders per store per day is the recurring threshold."],
  ["5. Conclusion", "The model is unproven in Tier-2, not disproven."],
];

export function Forge() {
  const { play } = useSound();
  const { push } = useToasts();
  const [render, setRender] = useState<Render>("pptx");
  const [pressing, setPressing] = useState(false);
  const [done, setDone] = useState(true);

  const press = () => {
    if (pressing) return;
    setPressing(true);
    setDone(false);
    [0, 180, 380].forEach((d) => window.setTimeout(() => play("click"), d));
    window.setTimeout(() => {
      setPressing(false);
      setDone(true);
      play("success");
      push(`${render === "pptx" ? "11 slides" : render + " plate"} rendered · byte-identical`, "#ff5b21");
    }, 1050);
  };

  const tab = RENDERS.find((r) => r.id === render)!;

  return (
    <div className="f-room">
      <header className="f-bar">
        <span>workshop 04 — artifact renderer</span>
        <span className="f-bar__c">FORGE®</span>
        <span className="f-bar__r">
          <span>spec → bytes</span>
          <span><b>{done ? "VALID" : "PRESSING"}</b></span>
        </span>
      </header>

      {/* ── hero ─────────────────────────────────────────────── */}
      <section className="f-hero">
        <div className="f-hero__meta">
          <span>independent artifact workshop / <b>five renderers</b></span>
          <span>input <b>debate.brief — a4</b></span>
        </div>

        <h1 className="f-display">
          spec in
          <br />
          <span>plate out</span>
          <small>
            the model writes a schema-checked document spec. the renderer writes the bytes.
            <br />
            no model-authored xml, no absolute slide coordinates, no invented formulas.
          </small>
        </h1>

        <div className="f-plate f-plate--a" aria-hidden="true">
          <div className="f-plate__inner">
            <span className="f-plate__k">plate 04 / 11</span>
            <span className="f-plate__t">The density threshold</span>
            <span className="f-plate__l">1,100–1,300 orders per store per day [3]</span>
          </div>
        </div>

        <div className="f-plate f-plate--b" aria-hidden="true">
          <div className="f-plate__inner">
            <span className="f-plate__bar" />
            <span className="f-plate__k">stamped</span>
            <span className="f-plate__t">41 ms</span>
          </div>
        </div>

        <div className="f-marquee" aria-hidden="true">
          <div className="f-marquee__track">
            {[0, 1].map((k) => (
              <span key={k}>
                deck.spec <i>×</i> 11 plates <i>×</i> one claim per plate <i>×</i> every bullet carries a source id
                <i>×</i> no bullet over 14 words <i>×</i> golden tests 14 / 14 <i>×</i> deterministic <i>×</i>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── workshop ─────────────────────────────────────────── */}
      <div className="f-grid">
        <aside className="f-bay f-bay--l">
          <div className="f-bay__h">
            <span>input / <b>chain</b></span>
            <span>a4</span>
          </div>

          <div className="f-chain">
            {[
              ["a1", "research.answer", "scout"],
              ["a4", "debate.brief", "scout"],
              ["deck.spec", "draft", "forge"],
            ].map(([id, kind, tool]) => (
              <div key={id} className="f-chain__row">
                <span className="f-chain__dot" />
                <b style={{ marginLeft: 0 }}>{id}</b>
                <span>{kind}</span>
                <span style={{ marginLeft: "auto", opacity: 0.6 }}>{tool}</span>
              </div>
            ))}
          </div>

          <div className="f-bay__h" style={{ marginTop: 22 }}>
            <span>deck.spec</span>
            <span style={{ color: "var(--f-ember)" }}>schema ✓</span>
          </div>

          <div className="f-spec">
            <div><span className="c">{"{"}</span></div>
            {FORGE_SPEC.map(([k, v]) => (
              <div key={k as string} style={{ paddingLeft: 10 }}>
                <span className="k">"{k}"</span><span className="c">: </span>
                {Array.isArray(v) ? (
                  <>
                    <span className="c">[</span>
                    {(v as string[]).map((item) => (
                      <div key={item} style={{ paddingLeft: 12 }}><span className="s">"{item}"</span><span className="c">,</span></div>
                    ))}
                    <span className="c">]</span>
                  </>
                ) : (
                  <><span className={/^\d+$/.test(v as string) ? "n" : "s"}>{/^\d+$/.test(v as string) ? v : `"${v}"`}</span><span className="c">,</span></>
                )}
              </div>
            ))}
            <div><span className="c">{"}"}</span></div>
          </div>

          <div className="f-actions">
            <button className="f-btn f-btn--fire" onClick={press} onMouseEnter={() => play("hover")}>
              <Hammer size={11} /> {pressing ? "pressing" : "render"}
            </button>
          </div>

          <div className="f-meta-row" style={{ marginTop: 18 }}>
            <span>renderer <b>{tab.lib}</b></span>
            <span>time <b>41ms</b></span>
            <span>model calls <b>0</b></span>
          </div>
        </aside>

        <section className="f-bay">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div className="f-tabs" role="tablist" aria-label="Renderers">
              {RENDERS.map((r) => (
                <button
                  key={r.id}
                  className={`f-tab ${render === r.id ? "is-on" : ""}`}
                  onClick={() => { setRender(r.id); setDone(false); play("tick"); }}
                  role="tab"
                  aria-selected={render === r.id}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <span className="f-meta-row"><span>out <b>.{render === "image" ? "png" : render}</b></span></span>
          </div>

          <div className={`f-stage ${pressing ? "is-pressing" : ""}`}>
            {done && <div className="f-stamp">{pressing ? "pressing" : "spec valid"}</div>}

            {render === "pptx" && (
              <div className="f-slides">
                {FORGE_SLIDES.map((s, i) => (
                  <button
                    key={s.t}
                    className="f-slide"
                    style={{ opacity: done ? 1 : 0.25 }}
                    onMouseEnter={() => play("hover")}
                  >
                    {s.bar && <span className="f-slide__bar" />}
                    <span className="f-slide__t">{s.t}</span>
                    <span className="f-slide__l">{s.l}</span>
                    <span className="f-slide__n">{String(i + 1).padStart(2, "0")}</span>
                  </button>
                ))}
              </div>
            )}

            {render === "pdf" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
                {[0, 1].map((p) => (
                  <div key={p} className="f-doc" style={{ maxWidth: "none", padding: "18px 20px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span className="f-doc__k">pantheon · debate brief</span>
                      <span className="f-doc__k">p. {p + 1} / 4</span>
                    </div>
                    <div className="f-doc__t" style={{ fontSize: 15, marginTop: 8 }}>
                      {p === 0 ? "Dark stores are the future of Indian retail" : "Where the thesis breaks"}
                    </div>
                    <div className="f-doc__rule" />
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
                      <div key={line} className="f-doc__b" style={{ marginTop: 6 }}>— {line}</div>
                    ))}
                    <div className="f-doc__k" style={{ marginTop: 12 }}>anchors: a1#c1–c4 · a4#for2–4</div>
                  </div>
                ))}
              </div>
            )}

            {render === "docx" && (
              <div className="f-doc">
                <div className="f-doc__k">bba-301 · marketing management · assignment</div>
                <div className="f-doc__t">Quick-commerce in Tier-2 India: growth or subsidy?</div>
                <div className="f-doc__m">Aarav Mehta · 08 Dec 2026 · APA 7</div>
                <div className="f-doc__rule" />
                {DOC_SECTIONS.map(([h, b]) => (
                  <div key={h}>
                    <div className="f-doc__h">{h}</div>
                    <div className="f-doc__b">{b}</div>
                  </div>
                ))}
                <div className="f-doc__k" style={{ marginTop: 14 }}>
                  styles: heading 2 · body · caption — template “ledger-academic”
                </div>
              </div>
            )}

            {render === "xlsx" && (
              <div className="f-sheet">
                <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 9px", borderBottom: "1px solid rgba(233,227,214,0.16)" }}>
                  <span style={{ color: "var(--f-bone)" }}>unit-economics.xlsx</span>
                  <span style={{ color: "var(--f-dim)" }}>sheet1 · formulas live</span>
                </div>
                <table>
                  <thead>
                    <tr>{SHEET[0].map((h) => <th key={h}>{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {SHEET.slice(1).map((row) => (
                      <tr key={row[0]}>
                        {row.map((c, i) => (
                          <td key={i} className={i === 3 ? (c.startsWith("-") ? "up" : "down") : undefined}>{c}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div style={{ padding: "6px 9px", color: "var(--f-dim)", fontSize: 8.5 }}>
                  A7: =ROUND(C2/density,0) · formula validated, never model-authored
                </div>
              </div>
            )}

            {render === "image" && (
              <div className="f-img">
                <div className="f-img__canvas">
                  <i />
                  <div className="f-img__cap">
                    <span>01 · cover</span>
                    <b>Density decides,<br />not discounting.</b>
                  </div>
                </div>
                <div>
                  <div className="f-doc__k" style={{ color: "var(--f-dim)" }}>chart · spec → svg</div>
                  <div className="f-bars">
                    {[62, 88, 51, 96, 71, 84].map((h, i) => (
                      <i key={i} style={{ height: `${h}%`, opacity: i % 2 ? 0.55 : 1 }} />
                    ))}
                  </div>
                  <div className="f-doc__k" style={{ color: "var(--f-dim)", marginTop: 8 }}>orders per store per day</div>
                  <p style={{ fontSize: 10.5, lineHeight: 1.5, color: "var(--f-dim)", marginTop: 10 }}>
                    Bar heights come from the sheet, not the model — the axis cannot lie.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="f-actions">
            <button
              className="f-btn"
              onClick={() => { play("success"); push(`exported · debate-seminar.${render === "image" ? "png" : render}`, "#ff5b21"); }}
              onMouseEnter={() => play("hover")}
            >
              <Download size={11} /> export
            </button>
            <button className="f-btn" onClick={() => play("tick")} onMouseEnter={() => play("hover")}>
              edit spec
            </button>
            <span className="f-meta-row" style={{ marginLeft: "auto" }}>
              <span>golden tests <b>14 / 14</b></span>
            </span>
          </div>
        </section>
      </div>

      <footer style={{ padding: "14px 22px", display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }} className="f-meta-row">
        <span>forge · foundry · one plate at a time</span>
        <span style={{ display: "flex", gap: 8 }}>
          {[
            ["quill", "#ffb86b"],
            ["kronos", "#b79cff"],
            ["scout", "#8ff0ff"],
          ].map(([n, c]) => (
            <button
              key={n}
              className="f-btn"
              style={{ padding: "6px 10px" }}
              onClick={() => { play("transfer"); push(`plate → ${n} · context bundled`, c); }}
              onMouseEnter={() => play("hover")}
            >
              send to {n} <ArrowUpRight size={9} />
            </button>
          ))}
        </span>
      </footer>
    </div>
  );
}
