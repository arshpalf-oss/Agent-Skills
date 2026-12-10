export type Tool = {
  id: "scout" | "quill" | "forge" | "kronos" | "study";
  n: string;
  name: string;
  tag: string;
  line: string;
};

/** The five tools of Axiom. Copy is placeholder-level and lives only here. */
export const TOOLS: Tool[] = [
  { id: "scout", n: "01", name: "Scout", tag: "Research", line: "Sourced answers, fact-checks, debate prep" },
  { id: "quill", n: "02", name: "Quill", tag: "Writing", line: "Letters, notes, broken English made formal" },
  { id: "forge", n: "03", name: "Forge", tag: "Make", line: "Decks, sheets, documents, images" },
  { id: "kronos", n: "04", name: "Kronos", tag: "Time", line: "Every day, every task, every reminder" },
  { id: "study", n: "05", name: "Study", tag: "Learn", line: "Lecture audio and keywords into notes" },
];
