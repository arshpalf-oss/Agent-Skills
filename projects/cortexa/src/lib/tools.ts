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

/** Facts taken from the product brief; "flows" are the hand-offs between tools. */
export const FEATURES: Record<Tool["id"], string[]> = {
  scout: ["Structured answers with sources", "Fact-checks with proof", "Debate points from any fact"],
  quill: ["Letters and notes", "Live voice into notes", "Broken English into formal"],
  forge: ["Slides, sheets, docs, PDFs", "Images", "Uses context from the other tools"],
  kronos: ["Any date shows that day in full", "Every task has its workbook", "Reminds before assignments and exams"],
  study: ["Type keywords, record the lecture", "Notes built when you press finish", "3 priority levels, 7 subjects"],
};
export const FLOWS_TEXT: Record<Tool["id"], string> = {
  scout: "Facts go to Quill and Forge",
  quill: "Drafts go to Forge",
  forge: "Receives from Scout, Quill and Study",
  kronos: "Reminds you about Study deadlines",
  study: "Sends notes to Kronos and Forge",
};
export const idx = (id: Tool["id"]) => TOOLS.findIndex((t) => t.id === id);
