/** Kronos data model, sample seed and date helpers. All of it is sample data kept in this browser only. */
export type Kind = "assignment" | "exam" | "lecture" | "personal";
export type Slot = "morning" | "afternoon" | "evening";
export type Task = {
  id: string;
  title: string;
  subject: string;
  kind: Kind;
  date: string | null; // YYYY-MM-DD, null = backlog
  time?: string; // HH:MM
  slot?: Slot;
  done: boolean;
  remind: boolean;
  checklist: { id: string; t: string; done: boolean }[];
  notes: string;
  sessions: { at: string; mins: number }[];
  links: { tool: "scout" | "quill" | "forge" | "study"; label: string }[];
};

export const SUBJECTS = ["Accounting", "Economics", "Marketing", "Business Law", "Statistics", "Organisational Behaviour", "Corporate Finance"];
export const KIND_LABEL: Record<Kind, string> = { assignment: "Assignment", exam: "Exam", lecture: "Lecture", personal: "Personal" };

const pad = (n: number) => String(n).padStart(2, "0");
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000);
export const todayIso = () => iso(new Date());
export const daysIn = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const longDate = (s: string) => { const d = parse(s); return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
export const dueLabel = (date: string, today: string) => {
  const n = daysBetween(today, date);
  return n === 0 ? "Today" : n === 1 ? "Tomorrow" : n === -1 ? "Yesterday" : n < 0 ? `${-n} days ago` : `In ${n} days`;
};

let seq = 0;
export const uid = () => `t${Date.now().toString(36)}${(seq++).toString(36)}`;

const T = (title: string, subject: string, kind: Kind, off: number | null, time: string | undefined, done = false, extra: Partial<Task> = {}): [number | null, Task] => [off, {
  id: uid(), title, subject, kind, date: null, time, done, remind: kind === "exam" || kind === "assignment", checklist: [], notes: "", sessions: [], links: [], ...extra,
}];
const C = (...t: string[]) => t.map((x, i) => ({ id: `c${i}${x.length}`, t: x, done: false }));

/** Sample tasks laid out relative to today so the board always looks lived in. */
export function seed(today: string): Task[] {
  const rows: [number | null, Task][] = [
    T("Economics lecture: inflation and interest rates", "Economics", "lecture", -2, "10:00", true),
    T("Accounting problem set 4", "Accounting", "assignment", -2, "18:00", true, { checklist: C("Questions 1 to 5", "Questions 6 to 10", "Check totals") }),
    T("Marketing case study draft", "Marketing", "assignment", -1, "17:00", false, { notes: "Pick the brand first. Ask Scout for two sourced facts.", checklist: C("Choose the company", "Outline the 4 Ps", "Write the draft") }),
    T("Statistics lecture: hypothesis testing", "Statistics", "lecture", -1, "09:00", true),
    T("Corporate Finance lecture: capital structure", "Corporate Finance", "lecture", 0, "09:00", true),
    T("Business Law assignment: contracts", "Business Law", "assignment", 0, "16:00", false, { checklist: C("Read the case brief", "List the key clauses", "Write 800 words"), links: [{ tool: "scout", label: "Contract law, sourced answer (sample)" }] }),
    T("Revise Economics chapter 6", "Economics", "personal", 0, "20:00", false),
    T("Organisational Behaviour presentation", "Organisational Behaviour", "assignment", 2, "14:00", false, { checklist: C("Slide outline", "Examples", "Rehearse once"), links: [{ tool: "forge", label: "Deck draft (sample)" }] }),
    T("Accounting mid-term exam", "Accounting", "exam", 4, "10:00", false, { checklist: C("Ledgers and trial balance", "Depreciation methods", "Past paper"), links: [{ tool: "study", label: "Accounting notes (sample)" }] }),
    T("Statistics assignment 3", "Statistics", "assignment", 5, "23:59", false),
    T("Marketing quiz", "Marketing", "exam", 7, "11:30", false),
    T("Corporate Finance case: borrow or issue shares", "Corporate Finance", "assignment", 9, "17:00", false, { links: [{ tool: "scout", label: "Debate points (sample)" }] }),
    T("Economics end-term exam", "Economics", "exam", 12, "10:00", false),
    T("Plan next week", "Organisational Behaviour", "personal", null, undefined, false),
    T("Email professor about the Law case", "Business Law", "personal", null, undefined, false),
  ];
  return rows.map(([off, t]) => ({ ...t, date: off === null ? null : addDays(today, off) }));
}
