import { THEMES, type FDoc, type ThemeId } from "./forgeData";

export type Built = { blob: Blob; name: string; note: string };
const clean = (t: string) => t.replace(/\s+/g, " ").trim();
const isMark = (t: string) => /^[★●○]/.test(t);
const MAX_BUL = 6;
const sheetName = (t: string, used: Set<string>) => { let n = t.replace(/[\\/?*[\]:]/g, " ").trim().slice(0, 28) || "Sheet"; let k = n, i = 2; while (used.has(k.toLowerCase())) k = `${n.slice(0, 25)} ${i++}`; used.add(k.toLowerCase()); return k; };

/* ---------------- PPTX ---------------- */
export async function buildPptx(doc: FDoc, theme: ThemeId): Promise<Built> {
  const P = (await import("pptxgenjs")).default; const T = THEMES[theme];
  const p = new P(); p.layout = "LAYOUT_16x9"; p.title = doc.title;
  const font = "Calibri"; let n = 0;
  const base = () => { const s = p.addSlide(); s.background = { color: T.bg }; s.addShape("rect", { x: 0, y: 0, w: 0.18, h: 5.625, fill: { color: T.acc }, line: { color: T.acc, width: 0 } }); n++; return s; };
  const foot = (s: ReturnType<typeof base>) => s.addText(`${doc.title}  ·  ${n}`, { x: 0.7, y: 5.2, w: 8.6, h: 0.3, fontSize: 10, color: T.mut, fontFace: font });
  const t = base();
  t.addText(doc.title, { x: 0.7, y: 1.6, w: 8.6, h: 1.6, fontSize: 38, bold: true, color: T.fg, fontFace: font, valign: "bottom", fit: "shrink" });
  if (doc.subtitle) t.addText(doc.subtitle, { x: 0.7, y: 3.3, w: 8.6, h: 0.7, fontSize: 18, color: T.acc, fontFace: font, valign: "top" });
  let slides = 1;
  for (const b of doc.blocks) {
    const chunks: string[][] = []; const all = [...b.bullets, ...b.paras];
    for (let i = 0; i < Math.max(all.length, 1); i += MAX_BUL) chunks.push(all.slice(i, i + MAX_BUL));
    if (b.table && !all.length) chunks.length = 0;
    chunks.forEach((c, ci) => {
      const s = base(); slides++;
      s.addText(clean(b.heading) + (ci ? " (cont.)" : ""), { x: 0.7, y: 0.4, w: 8.6, h: 0.9, fontSize: 28, bold: true, color: T.fg, fontFace: font, fit: "shrink" });
      s.addShape("rect", { x: 0.7, y: 1.28, w: 1.0, h: 0.05, fill: { color: T.acc }, line: { color: T.acc, width: 0 } });
      if (c.length) s.addText(c.map((x) => ({ text: x.replace(/^[★●○]\s*/, (m) => m), options: { bullet: !isMark(x), bold: x.startsWith("★"), breakLine: true } })), { x: 0.7, y: 1.5, w: 8.6, h: 3.5, fontSize: c.length > 4 ? 18 : 22, color: T.fg, fontFace: font, valign: "top", paraSpaceAfter: 8, fit: "shrink" });
      if (b.notes.length && ci === 0) s.addNotes(b.notes.join("\n"));
      foot(s);
    });
    if (b.table) {
      const s = base(); slides++;
      s.addText(clean(b.heading), { x: 0.7, y: 0.4, w: 8.6, h: 0.9, fontSize: 28, bold: true, color: T.fg, fontFace: font });
      const rows = b.table.slice(0, 14);
      s.addTable(rows.map((r, i) => r.map((c) => ({ text: c, options: { bold: i === 0, color: i === 0 ? T.onAcc : T.fg, fill: { color: i === 0 ? T.acc : T.bg }, fontFace: font } }))), { x: 0.7, y: 1.5, w: 8.6, fontSize: 12, border: { type: "solid", color: T.mut, pt: 0.5 }, autoPage: false });
      if (b.table.length > 14) s.addText(`Showing 14 of ${b.table.length} rows. The full table is in the spreadsheet format.`, { x: 0.7, y: 5.0, w: 8.6, h: 0.3, fontSize: 10, color: T.mut, fontFace: font });
      foot(s);
    }
  }
  const blob = (await p.write({ outputType: "blob" })) as Blob;
  return { blob, name: `${doc.title}.pptx`, note: `${slides} slides` };
}

/* ---------------- DOCX ---------------- */
export async function buildDocx(doc: FDoc, theme: ThemeId): Promise<Built> {
  const D = await import("docx"); const T = THEMES[theme];
  const kids: (InstanceType<typeof D.Paragraph> | InstanceType<typeof D.Table>)[] = [];
  kids.push(new D.Paragraph({ heading: D.HeadingLevel.TITLE, children: [new D.TextRun({ text: doc.title, bold: true })] }));
  if (doc.subtitle) kids.push(new D.Paragraph({ children: [new D.TextRun({ text: doc.subtitle, color: "666666", italics: true })], spacing: { after: 240 } }));
  const hdr = theme === "graphite" ? "FFC400" : theme === "paper" ? "DDE0FF" : "FFE9A8";
  for (const b of doc.blocks) {
    kids.push(new D.Paragraph({ heading: D.HeadingLevel.HEADING_1, text: clean(b.heading), spacing: { before: 280, after: 120 } }));
    for (const x of b.paras) kids.push(new D.Paragraph({ children: [new D.TextRun(x)], spacing: { after: 120 } }));
    for (const x of b.bullets) kids.push(isMark(x) ? new D.Paragraph({ children: [new D.TextRun({ text: x, bold: x.startsWith("★") })], indent: { left: 360 }, spacing: { after: 60 } }) : new D.Paragraph({ children: [new D.TextRun(x)], bullet: { level: 0 }, spacing: { after: 60 } }));
    for (const x of b.notes) kids.push(new D.Paragraph({ children: [new D.TextRun({ text: x, italics: true, color: "555555" })], indent: { left: 360 }, spacing: { after: 80 } }));
    if (b.table) kids.push(new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, rows: b.table.map((r, i) => new D.TableRow({ tableHeader: i === 0, children: r.map((c) => new D.TableCell({ shading: i === 0 ? { fill: hdr, type: D.ShadingType.CLEAR, color: "auto" } : undefined, children: [new D.Paragraph({ children: [new D.TextRun({ text: c, bold: i === 0 })] })] })) })) }));
  }
  const d = new D.Document({ title: doc.title, creator: "Axiom Forge", styles: { default: { document: { run: { font: "Calibri", size: 22 } } } }, sections: [{ children: kids, footers: { default: new D.Footer({ children: [new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: [new D.TextRun({ children: [`${doc.title}  ·  `, D.PageNumber.CURRENT], color: "888888", size: 18 })] })] }) } }] });
  void T;
  return { blob: await D.Packer.toBlob(d), name: `${doc.title}.docx`, note: `${doc.blocks.length} sections` };
}

/* ---------------- XLSX ---------------- */
export async function buildXlsx(doc: FDoc, theme: ThemeId, totals: boolean): Promise<Built> {
  const X = (await import("exceljs")).default; const T = THEMES[theme];
  const wb = new X.Workbook(); wb.creator = "Axiom Forge"; const used = new Set<string>(); let sheets = 0, formulas = 0;
  const head = (ws: import("exceljs").Worksheet) => { const r = ws.getRow(1); r.font = { bold: true, color: { argb: "FF" + T.onAcc } }; r.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + T.acc } }; ws.views = [{ state: "frozen", ySplit: 1 }]; };
  const width = (ws: import("exceljs").Worksheet) => ws.columns.forEach((c) => { let m = 8; c.eachCell?.({ includeEmpty: false }, (cell) => { m = Math.max(m, String(cell.value ?? "").length + 2); }); c.width = Math.min(60, m); });
  for (const b of doc.blocks) {
    if (!b.table || b.table.length < 1) continue;
    const ws = wb.addWorksheet(sheetName(b.heading, used)); sheets++;
    const rows = b.table, cols = Math.max(...rows.map((r) => r.length));
    rows.forEach((r) => ws.addRow(Array.from({ length: cols }, (_, i) => { const v = (r[i] ?? "").trim(); return /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v; })));
    head(ws);
    if (totals && rows.length > 2) {
      const sums: (string | { formula: string })[] = []; let any = false;
      for (let c = 1; c <= cols; c++) { const numeric = rows.slice(1).every((r) => /^-?\d+(\.\d+)?$/.test((r[c - 1] ?? "").trim())); if (c === 1) sums.push("Total"); else if (numeric) { const L = ws.getColumn(c).letter; sums.push({ formula: `SUM(${L}2:${L}${rows.length})` }); any = true; formulas++; } else sums.push(""); }
      if (any) { const r = ws.addRow(sums.map((s) => (typeof s === "string" ? s : ({ formula: s.formula } as never)))); r.font = { bold: true }; }
    }
    width(ws);
  }
  if (!sheets) {
    const ws = wb.addWorksheet("Outline"); sheets++;
    ws.addRow(["Section", "Item", "Type"]); head(ws);
    for (const b of doc.blocks) { for (const x of b.bullets) ws.addRow([b.heading, x, "point"]); for (const x of b.paras) ws.addRow([b.heading, x, "text"]); for (const x of b.notes) ws.addRow([b.heading, x, "note"]); }
    width(ws);
  }
  const buf = await wb.xlsx.writeBuffer();
  return { blob: new Blob([buf as ArrayBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), name: `${doc.title}.xlsx`, note: `${sheets} sheet${sheets === 1 ? "" : "s"}${formulas ? `, ${formulas} total formula${formulas === 1 ? "" : "s"}` : ""}` };
}

/* ---------------- PDF ---------------- */
const LATIN = (s: string) => s.replace(/[★]/g, "*").replace(/[●]/g, "-").replace(/[○]/g, "o").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/·/g, "-").replace(/…/g, "...");
export const hasNonLatin = (d: FDoc) => /[^\u0000-ÿ★●○‘’“”–—…·]/.test([d.title, d.subtitle, ...d.blocks.flatMap((b) => [b.heading, ...b.bullets, ...b.paras, ...b.notes, ...(b.table ?? []).flat()])].join(" "));
export async function buildPdf(doc: FDoc, theme: ThemeId): Promise<Built> {
  const { jsPDF } = await import("jspdf"); const T = THEMES[theme];
  const pdf = new jsPDF({ unit: "pt", format: "a4" }); const W = pdf.internal.pageSize.getWidth(), H = pdf.internal.pageSize.getHeight(), M = 56; let y = M;
  const rgb = (h: string): [number, number, number] => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  const need = (h: number) => { if (y + h > H - M) { pdf.addPage(); y = M; } };
  const write = (text: string, size: number, style: "normal" | "bold" | "italic", color: [number, number, number], indent = 0, gap = 4) => {
    pdf.setFont("helvetica", style); pdf.setFontSize(size); pdf.setTextColor(...color);
    const lines = pdf.splitTextToSize(LATIN(text), W - M * 2 - indent) as string[];
    for (const l of lines) { need(size * 1.4); pdf.text(l, M + indent, y); y += size * 1.4; } y += gap;
  };
  pdf.setFillColor(...rgb(T.acc)); pdf.rect(0, 0, W, 10, "F");
  y += 24; write(doc.title, 26, "bold", [20, 20, 20], 0, 6); if (doc.subtitle) write(doc.subtitle, 13, "italic", [100, 100, 100], 0, 14);
  for (const b of doc.blocks) {
    need(60); y += 8; write(b.heading, 16, "bold", [20, 20, 20], 0, 2); pdf.setDrawColor(...rgb(T.acc)); pdf.setLineWidth(2); pdf.line(M, y - 2, M + 40, y - 2); y += 8;
    for (const x of b.paras) write(x, 11, "normal", [40, 40, 40]);
    for (const x of b.bullets) write(isMark(x) ? x : `-  ${x}`, 11, x.startsWith("★") ? "bold" : "normal", [40, 40, 40], 10, 2);
    for (const x of b.notes) write(x, 10, "italic", [110, 110, 110], 10, 2);
    if (b.table) {
      const cols = Math.max(...b.table.map((r) => r.length)), cw = (W - M * 2) / cols; y += 4;
      b.table.forEach((r, i) => { const hs = r.map((c) => pdf.splitTextToSize(LATIN(c), cw - 8) as string[]); const rh = Math.max(...hs.map((l) => l.length), 1) * 13 + 6; need(rh);
        if (i === 0) { pdf.setFillColor(...rgb(T.acc)); pdf.rect(M, y - 11, W - M * 2, rh, "F"); }
        pdf.setFont("helvetica", i === 0 ? "bold" : "normal"); pdf.setFontSize(10); pdf.setTextColor(i === 0 ? 20 : 40, i === 0 ? 20 : 40, i === 0 ? 20 : 40);
        hs.forEach((l, c) => l.forEach((ln, k) => pdf.text(ln, M + c * cw + 4, y + k * 13)));
        pdf.setDrawColor(210); pdf.setLineWidth(0.5); pdf.line(M, y - 11 + rh, W - M, y - 11 + rh); y += rh; });
    }
  }
  const pages = pdf.getNumberOfPages();
  for (let i = 1; i <= pages; i++) { pdf.setPage(i); pdf.setFont("helvetica", "normal"); pdf.setFontSize(9); pdf.setTextColor(140, 140, 140); pdf.text(`${LATIN(doc.title)}  -  ${i} / ${pages}`, W / 2, H - 28, { align: "center" }); }
  return { blob: pdf.output("blob"), name: `${doc.title}.pdf`, note: `${pages} page${pages === 1 ? "" : "s"}` };
}

/* ---------------- PNG cards ---------------- */
export type Card = "points" | "highlight" | "poster"; export type Size = "square" | "portrait" | "wide";
export const SIZES: Record<Size, [number, number]> = { square: [1080, 1080], portrait: [1080, 1350], wide: [1920, 1080] };
function wrap(c: CanvasRenderingContext2D, text: string, w: number): string[] { const out: string[] = []; let line = ""; for (const word of text.split(/\s+/)) { const t = line ? line + " " + word : word; if (c.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; } if (line) out.push(line); return out; }
export async function buildPng(doc: FDoc, theme: ThemeId, card: Card, size: Size): Promise<Built> {
  const T = THEMES[theme]; const [W, H] = SIZES[size]; const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d")!;
  try { await Promise.all([document.fonts.load('700 40px "Instrument Serif"'), document.fonts.load('400 40px "Geist Variable"')]); } catch { /* fall back to system fonts */ }
  const col = (h: string) => "#" + h; const pad = W * 0.08;
  c.fillStyle = col(T.bg); c.fillRect(0, 0, W, H);
  c.strokeStyle = col(T.mut) + "33"; c.lineWidth = 1; for (let x = 0; x < W; x += 54) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y < H; y += 54) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  c.fillStyle = col(T.acc); c.fillRect(0, 0, W * 0.025, H);
  const sans = '"Geist Variable","Segoe UI",Arial,sans-serif', serif = '"Instrument Serif",Georgia,serif';
  const lines = (text: string, font: string, x: number, y: number, w: number, lh: number, color: string) => { c.font = font; c.fillStyle = color; const ls = wrap(c, text, w); ls.forEach((l, i) => c.fillText(l, x, y + i * lh)); return y + ls.length * lh; };
  c.textBaseline = "alphabetic";
  const first = doc.blocks[0]; const pts = [...(first?.bullets ?? []), ...(first?.paras ?? [])];
  if (card === "points") {
    let y = lines(doc.title, `italic 400 ${W * 0.07}px ${serif}`, pad, H * 0.17, W - pad * 2, W * 0.08, col(T.fg)) + 10;
    if (first) { c.font = `600 ${W * 0.024}px ${sans}`; c.fillStyle = col(T.acc); c.fillText(first.heading.toUpperCase(), pad, y + W * 0.02); y += W * 0.07; }
    const room = H - y - H * 0.12, per = Math.min(5, Math.max(1, Math.floor(room / (W * 0.13))));
    pts.slice(0, per).forEach((p) => { c.fillStyle = col(T.acc); c.beginPath(); c.arc(pad + 10, y - W * 0.01, 9, 0, 7); c.fill(); y = lines(p.replace(/^[★●○]\s*/, ""), `400 ${W * 0.03}px ${sans}`, pad + 40, y, W - pad * 2 - 40, W * 0.042, col(T.fg)) + W * 0.03; });
    if (pts.length > per) { c.font = `400 ${W * 0.022}px ${sans}`; c.fillStyle = col(T.mut); c.fillText(`+ ${pts.length - per} more in the document`, pad, y); }
  } else if (card === "highlight") {
    const best = doc.blocks.flatMap((b) => b.bullets).find((x) => x.startsWith("★")) ?? pts[0] ?? doc.subtitle ?? doc.title;
    c.font = `italic 400 ${W * 0.2}px ${serif}`; c.fillStyle = col(T.acc); c.fillText("“", pad, H * 0.26);
    const end = lines(best.replace(/^[★●○]\s*/, ""), `italic 400 ${W * 0.062}px ${serif}`, pad, H * 0.34, W - pad * 2, W * 0.075, col(T.fg));
    c.font = `500 ${W * 0.026}px ${sans}`; c.fillStyle = col(T.mut); c.fillText(doc.title, pad, Math.min(H - H * 0.1, end + W * 0.06));
  } else {
    const end = lines(doc.title, `italic 400 ${W * 0.11}px ${serif}`, pad, H * 0.42, W - pad * 2, W * 0.12, col(T.fg));
    if (doc.subtitle) lines(doc.subtitle, `400 ${W * 0.034}px ${sans}`, pad, end + W * 0.03, W - pad * 2, W * 0.046, col(T.acc));
  }
  c.font = `500 ${W * 0.02}px ${sans}`; c.fillStyle = col(T.mut); c.fillText("Made with Axiom Forge", pad, H - H * 0.05);
  const blob = await new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("The browser could not make the image"))), "image/png"));
  return { blob, name: `${doc.title} ${card}.png`, note: `${W} x ${H} px` };
}
