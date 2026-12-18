/**
 * Scripted sample results for Scout. All of this is SAMPLE content (textbook-level finance, no statistics)
 * so nothing here can pass as a real citation. The real tool will replace this file with live research.
 */
export type Mode = "ask" | "fact" | "debate" | "history";
export type Part = string | { ref: number };
export type Block = { id: string; label: string; side?: "for" | "against"; parts: Part[] };
export type Source = {
  id: number;
  domain: string;
  title: string;
  kind: string;
  cred: number; // 0..100 sample credibility score
  excerpt: string;
  stance?: "supports" | "contradicts" | "context";
  url?: string;
};
export type Verdict = "TRUE" | "FALSE" | "MISLEADING" | "UNVERIFIED";
export type Live = { provider: string; model: string; ms: number; via: string; note: string; unsourced: boolean };
export type Result = { mode: Exclude<Mode, "history">; query: string; headline: string; blocks: Block[]; sources: Source[]; verdict?: Verdict; why?: string; live?: Live };

const S = (id: number, domain: string, title: string, kind: string, cred: number, excerpt: string, stance?: Source["stance"]): Source => ({ id, domain, title, kind, cred, excerpt, stance });

export const RESULTS: Result[] = [
  {
    mode: "ask", query: "How do interest rates affect inflation?", headline: "Higher rates cool prices, with a delay.",
    blocks: [{ id: "a1", label: "Answer", parts: [
      "When a central bank raises its policy rate, borrowing becomes more expensive for households and firms. ", { ref: 1 },
      " Spending and investment slow, which reduces demand pressure on prices. ", { ref: 2 },
      " The effect is not immediate: it usually builds over several quarters, so banks act on forecasts rather than today's numbers. ", { ref: 3 },
      " Rate rises can also strengthen the currency, which lowers the cost of imports. ", { ref: 4 },
    ] }],
    sources: [
      S(1, "centralbank.example", "Monetary policy transmission, explainer", "Central bank note", 92, "Policy rate changes pass through to loan and deposit rates, shifting the cost of credit.", "supports"),
      S(2, "econ-textbook.example", "Aggregate demand and the price level", "Textbook chapter", 88, "Lower demand relative to supply reduces upward pressure on the general price level.", "supports"),
      S(3, "research-paper.example", "Long and variable lags", "Working paper", 81, "The full effect of a rate change is spread over time rather than arriving at once.", "context"),
      S(4, "econ-textbook.example", "Exchange rates and import prices", "Textbook chapter", 84, "A stronger currency makes imported goods cheaper in domestic terms.", "supports"),
    ],
  },
  {
    mode: "ask", query: "What is the difference between revenue and profit?", headline: "Revenue is what comes in. Profit is what is left.",
    blocks: [{ id: "a1", label: "Answer", parts: [
      "Revenue is the total value of sales before any cost is taken out. ", { ref: 1 },
      " Profit is revenue minus costs; gross, operating and net profit differ in which costs have been subtracted. ", { ref: 2 },
      " A company can grow revenue and still lose money if costs grow faster. ", { ref: 3 },
    ] }],
    sources: [
      S(1, "accounting-basics.example", "Reading an income statement", "Course notes", 86, "The top line of the income statement is revenue; everything below it is a deduction.", "supports"),
      S(2, "accounting-basics.example", "Gross, operating and net profit", "Course notes", 86, "Each profit level subtracts a wider set of costs from revenue.", "supports"),
      S(3, "finance-journal.example", "Growth versus profitability", "Journal article", 79, "Revenue growth alone does not indicate whether a firm earns a profit.", "context"),
    ],
  },
  {
    mode: "fact", query: "Printing more money always causes inflation", headline: "Not always. It depends on what the new money chases.",
    verdict: "MISLEADING",
    why: "Money supply growth can raise prices when it outpaces output, but the link is not automatic or immediate.",
    blocks: [{ id: "c1", label: "Claim", parts: ["Printing more money always causes inflation."] }],
    sources: [
      S(1, "econ-textbook.example", "Quantity theory of money", "Textbook chapter", 88, "Prices rise when money growth exceeds growth in output, if velocity is steady.", "supports"),
      S(2, "research-paper.example", "Money growth and prices after crises", "Working paper", 80, "Large increases in reserves have coexisted with low inflation when demand for money rose.", "contradicts"),
      S(3, "centralbank.example", "Balance sheet policy, explainer", "Central bank note", 92, "Effects depend on how new money enters the economy and on spare capacity.", "context"),
    ],
  },
  {
    mode: "fact", query: "A high P/E ratio always means a stock is overvalued", headline: "False. A high P/E can reflect expected growth.",
    verdict: "FALSE",
    why: "P/E compares price with current earnings. Fast-growing firms often trade at high P/E because earnings are expected to rise.",
    blocks: [{ id: "c1", label: "Claim", parts: ["A high P/E ratio always means a stock is overvalued."] }],
    sources: [
      S(1, "investing-basics.example", "What the P/E ratio shows", "Course notes", 85, "P/E is price divided by earnings per share and says nothing alone about fair value.", "contradicts"),
      S(2, "finance-journal.example", "Growth expectations and multiples", "Journal article", 79, "Higher expected growth is associated with higher valuation multiples.", "contradicts"),
      S(3, "investing-basics.example", "Comparing P/E within a sector", "Course notes", 85, "P/E is most useful when compared with peers and the firm's own history.", "context"),
    ],
  },
  {
    mode: "debate", query: "Should central banks target zero inflation?", headline: "Two sides, each tied to a source.",
    blocks: [
      { id: "f1", label: "For", side: "for", parts: ["Stable prices make long-term contracts and savings easier to plan. ", { ref: 1 }] },
      { id: "f2", label: "For", side: "for", parts: ["Even low inflation compounds, quietly eroding the value of money over decades. ", { ref: 2 }] },
      { id: "g1", label: "Against", side: "against", parts: ["Near zero leaves little room to cut rates in a downturn. ", { ref: 3 }] },
      { id: "g2", label: "Against", side: "against", parts: ["Small positive inflation can ease wage adjustment when firms resist pay cuts. ", { ref: 4 }] },
    ],
    sources: [
      S(1, "econ-textbook.example", "Costs of inflation", "Textbook chapter", 88, "Uncertainty about prices complicates saving, lending and contracting.", "supports"),
      S(2, "research-paper.example", "Price stability and purchasing power", "Working paper", 80, "Persistent inflation reduces the purchasing power of fixed incomes over time.", "supports"),
      S(3, "centralbank.example", "The lower bound on policy rates", "Central bank note", 92, "When rates are near zero, conventional easing has limited scope.", "contradicts"),
      S(4, "finance-journal.example", "Wage rigidity and inflation", "Journal article", 79, "Modest inflation allows real wages to fall without nominal pay cuts.", "contradicts"),
    ],
  },
  {
    mode: "debate", query: "Is a company better off borrowing or issuing shares?", headline: "Cheaper capital against more risk.",
    blocks: [
      { id: "f1", label: "For borrowing", side: "for", parts: ["Interest is usually tax-deductible, which lowers the effective cost of debt. ", { ref: 1 }] },
      { id: "f2", label: "For borrowing", side: "for", parts: ["Borrowing does not dilute existing owners' share of the firm. ", { ref: 2 }] },
      { id: "g1", label: "For shares", side: "against", parts: ["Equity has no fixed repayment, so it cannot force a default in a bad year. ", { ref: 3 }] },
      { id: "g2", label: "For shares", side: "against", parts: ["Heavy debt raises financial risk and can limit future borrowing. ", { ref: 4 }] },
    ],
    sources: [
      S(1, "corporate-finance.example", "Capital structure and tax shield", "Textbook chapter", 88, "Deductible interest reduces the after-tax cost of debt financing.", "supports"),
      S(2, "corporate-finance.example", "Dilution and control", "Textbook chapter", 88, "Issuing new shares spreads ownership across more holders.", "supports"),
      S(3, "finance-journal.example", "Financial distress costs", "Journal article", 79, "Fixed obligations increase the chance of distress when earnings fall.", "contradicts"),
      S(4, "corporate-finance.example", "Leverage and risk", "Textbook chapter", 88, "Higher leverage magnifies both gains and losses to shareholders.", "contradicts"),
    ],
  },
];

export const DEMOS: Record<Exclude<Mode, "history">, string[]> = {
  ask: RESULTS.filter((r) => r.mode === "ask").map((r) => r.query),
  fact: RESULTS.filter((r) => r.mode === "fact").map((r) => r.query),
  debate: RESULTS.filter((r) => r.mode === "debate").map((r) => r.query),
};

/** Exact match first, then loose word overlap, else the first sample of that mode (flagged to the user). */
export function lookup(mode: Exclude<Mode, "history">, q: string): { result: Result; exact: boolean } {
  const pool = RESULTS.filter((r) => r.mode === mode);
  const n = q.trim().toLowerCase();
  const exact = pool.find((r) => r.query.toLowerCase() === n);
  if (exact) return { result: exact, exact: true };
  const words = new Set(n.split(/\W+/).filter((w) => w.length > 3));
  let best = pool[0], score = 0;
  for (const r of pool) {
    const sc = r.query.toLowerCase().split(/\W+/).filter((w) => words.has(w)).length;
    if (sc > score) { best = r; score = sc; }
  }
  return { result: best, exact: false };
}
