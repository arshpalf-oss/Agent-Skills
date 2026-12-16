export type Tone = "formal" | "corporate" | "polite" | "short" | "friendly" | "email";
export const TONES: { id: Tone; name: string; hint: string }[] = [
  { id: "formal", name: "Formal", hint: "No slang or contractions, full sentences" },
  { id: "corporate", name: "Corporate", hint: "Workplace phrasing: at the earliest, kindly inform" },
  { id: "polite", name: "Polite", hint: "Softer requests: would like, could you please" },
  { id: "short", name: "Short", hint: "Fillers removed, tighter" },
  { id: "friendly", name: "Friendly", hint: "Warm, still correct" },
  { id: "email", name: "Email", hint: "Greeting, subject line and sign-off added" },
];
export type Change = { from: string; to: string; why: string };
export type Doc = { id: string; title: string; kind: "note" | "letter" | "rewrite" | "voice"; body: string; updated: string; versions: { id: string; at: string; label: string; body: string }[] };
export const uid = () => Math.random().toString(36).slice(2, 9);

/** Whole-word fixes. Each is a plain rule: nothing here understands meaning. */
const SLANG: [RegExp, string, string][] = [
  [/\bu\b/gi, "you", "chat spelling"], [/\bur\b/gi, "your", "chat spelling"], [/\b(pls|plz)\b/gi, "please", "chat spelling"],
  [/\b(thx|thanx)\b/gi, "thank you", "chat spelling"], [/\b(bcoz|bcz|coz|cuz)\b/gi, "because", "chat spelling"], [/\btmrw\b|\btmr\b/gi, "tomorrow", "chat spelling"],
  [/\bmsg\b/gi, "message", "abbreviation"], [/\bgonna\b/gi, "going to", "informal"], [/\bwanna\b/gi, "want to", "informal"], [/\bgotta\b/gi, "have to", "informal"],
  [/\bkinda\b/gi, "somewhat", "informal"], [/\blemme\b/gi, "let me", "informal"], [/\bya\b/gi, "you", "informal"], [/\bokay\b|\bok\b/gi, "all right", "informal"],
  [/\brevert back\b/gi, "revert", "'back' repeats 'revert'"], [/\breturn back\b/gi, "return", "'back' repeats 'return'"], [/\bdiscuss about\b/gi, "discuss", "'discuss' takes no 'about'"],
  [/\bmore better\b/gi, "better", "double comparative"], [/\bmost best\b/gi, "best", "double superlative"], [/\bcan able to\b/gi, "can", "double modal"],
  [/\bi am having\b/gi, "I have", "'having' is not used for this"], [/\bmyself ([A-Z][a-z]+)/g, "My name is $1", "introduction form"], [/\bsince (\d+) (days|weeks|months|years)\b/gi, "for $1 $2", "'since' needs a point in time, 'for' a duration"],
  [/\bdue to the reason that\b/gi, "because", "wordy"], [/\bdo the needful\b/gi, "take the necessary action", "stock phrase"],
];
const CONTR: [RegExp, string][] = [[/\bcan't\b|\bcant\b/gi, "cannot"], [/\bwon't\b|\bwont\b/gi, "will not"], [/\bdon't\b|\bdont\b/gi, "do not"], [/\bdoesn't\b|\bdoesnt\b/gi, "does not"], [/\bdidn't\b|\bdidnt\b/gi, "did not"], [/\bisn't\b|\bisnt\b/gi, "is not"], [/\baren't\b/gi, "are not"], [/\bwasn't\b/gi, "was not"], [/\bI'm\b|\bim\b/g, "I am"], [/\bI've\b/g, "I have"], [/\bI'll\b/g, "I will"], [/\bit's\b/gi, "it is"], [/\bthat's\b/gi, "that is"], [/\bwe're\b/gi, "we are"], [/\bthey're\b/gi, "they are"], [/\byou're\b/gi, "you are"], [/\bwould've\b/gi, "would have"]];
const FILLER = /\b(actually|basically|just|really|very|kind of|sort of|you know|i mean|like i said)\b,?\s*/gi;
const HINGLISH = new Set(["kya", "hai", "hain", "nahi", "nhi", "kal", "aaj", "bhai", "yaar", "matlab", "toh", "haan", "acha", "accha", "theek", "thik", "abhi", "bohot", "bahut", "kaise", "kyun", "mujhe", "aap", "ji", "karna", "karo", "chahiye", "wala", "wali"]);

const cap = (s: string) => s.replace(/(^\s*|[.!?]\s+|\n\s*)([a-z])/g, (_, a, b) => a + b.toUpperCase());
export const words = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);

export type Polished = { out: string; changes: Change[]; hinglish: string[]; subject?: string };
/** Rule-based clean-up. It fixes spelling shortcuts, contractions, spacing, capitals, a few common slips and applies tone rules. It does not rephrase. */
export function polish(input: string, tone: Tone, opts: { name?: string; to?: string } = {}): Polished {
  const changes: Change[] = [];
  let t = input.replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/ ?([,.!?;:])(?=\S)/g, "$1 ").replace(/ +([,.!?;:])/g, "$1").trim();
  const note = (rx: RegExp, to: string, why: string) => { t = t.replace(rx, (m, ...g) => { const rep = to.replace(/\$(\d)/g, (_, n) => g[Number(n) - 1] ?? ""); if (m !== rep) changes.push({ from: m, to: rep, why }); return rep; }); };
  const hg = Array.from(new Set((t.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => HINGLISH.has(w))));
  for (const [rx, to, why] of SLANG) note(rx, to, why);
  if (tone !== "friendly") for (const [rx, to] of CONTR) note(rx, to, "contraction");
  note(/\bi\b/g, "I", "capital I");
  note(/^(sir|madam|sir\/madam)\b(?!\s*[,.])/i, "$1,", "comma after the greeting");
  // run-on text: start a new sentence before "please" and before "I will / I request ..." unless a joining word comes first
  const JOIN = /^(because|that|and|but|so|if|when|as|which|since|while|though|although|then|or|to)$/i;
  t = t.replace(/(\w+) (please|thank you|I will|I shall|I would like|I request)\b/g, (m, w, k) => { if (JOIN.test(w) || /^(and|but|so)$/i.test(w)) return m; changes.push({ from: `${w} ${k}`, to: `${w}. ${k[0].toUpperCase()}${k.slice(1)}`, why: "run-on split into a new sentence" }); return `${w}. ${k[0].toUpperCase()}${k.slice(1)}`; });
  t = t.replace(/\s+([.!?])\1+/g, "$1").replace(/([!?]){2,}/g, (m) => { changes.push({ from: m, to: m[0], why: "repeated punctuation" }); return m[0]; });
  if (tone === "formal" || tone === "corporate" || tone === "polite" || tone === "email") t = t.replace(/!(?!\w)/g, () => { changes.push({ from: "!", to: ".", why: "exclamation marks are avoided in formal writing" }); return "."; });
  if (tone === "corporate" || tone === "email") {
    note(/\bas soon as possible\b|\basap\b/gi, "at the earliest", "workplace phrasing");
    note(/\blet me know\b/gi, "please inform me", "workplace phrasing");
    note(/\bget back to you\b/gi, "revert to you", "workplace phrasing");
    note(/\ba lot of\b/gi, "several", "workplace phrasing");
    note(/\bthanks\b/gi, "Thank you", "workplace phrasing");
  }
  if (tone === "polite" || tone === "email") {
    note(/\bI want to\b/g, "I would like to", "softer request");
    note(/\bI want\b/g, "I would like", "softer request");
    note(/\bcan you\b/gi, "could you please", "softer request");
    note(/\bgive me\b/gi, "could you please give me", "softer request");
    note(/\bsend me\b/gi, "could you please send me", "softer request");
  }
  if (tone === "short") t = t.replace(FILLER, (m) => { changes.push({ from: m.trim(), to: "", why: "filler word" }); return ""; }).replace(/\bI think that\b/gi, () => { changes.push({ from: "I think that", to: "", why: "filler" }); return ""; });
  if (tone === "friendly") { note(/^(dear sir\/madam|dear sir|to whom it may concern),?/i, "Hi,", "warmer greeting"); note(/\bkindly\b/gi, "please", "warmer wording"); }
  t = t.replace(/ {2,}/g, " ").replace(/\s+([,.])/g, "$1").trim();
  const before = t; t = cap(t); if (t !== before) changes.push({ from: "lower-case sentence starts", to: "capitals", why: "capitalised sentence starts" });
  if (t && !/[.!?]$/.test(t) && !/\n$/.test(t)) { t += "."; changes.push({ from: "(no full stop)", to: ".", why: "added the closing full stop" }); }
  if (tone === "polite" && t && !/thank/i.test(t)) { t += "\n\nThank you for your time."; changes.push({ from: "", to: "Thank you for your time.", why: "polite closing added" }); }
  if (tone === "friendly" && t && !/thank|thanks/i.test(t)) { t += "\n\nThanks!"; changes.push({ from: "", to: "Thanks!", why: "friendly closing added" }); }
  let subject: string | undefined;
  if (tone === "email") {
    const first = t.split(/(?<=[.!?])\s/)[0].replace(/[.!?]$/, "");
    subject = first.split(/\s+/).slice(0, 9).join(" ");
    const greet = opts.to?.trim() ? `Dear ${opts.to.trim()},` : "Dear Sir or Madam,";
    t = `${greet}\n\n${t}\n\nRegards,\n${opts.name?.trim() || "[Your name]"}`;
    changes.push({ from: "", to: "greeting, subject line and sign-off", why: "email layout" });
  }
  return { out: t, changes, hinglish: hg, subject };
}

/** Word-level diff (longest common subsequence). Capped so a long text cannot freeze the page. */
export type Seg = { t: string; k: "same" | "del" | "ins" };
export function diff(a: string, b: string): Seg[] {
  const x = a.split(/(\s+)/).filter(Boolean), y = b.split(/(\s+)/).filter(Boolean);
  if (x.length * y.length > 400000) return [{ t: a, k: "del" }, { t: b, k: "ins" }];
  const n = x.length, m = y.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: Seg[] = []; let i = 0, j = 0;
  const push = (t: string, k: Seg["k"]) => { const l = out[out.length - 1]; if (l && l.k === k) l.t += t; else out.push({ t, k }); };
  while (i < n && j < m) { if (x[i] === y[j]) { push(x[i], "same"); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) push(x[i++], "del"); else push(y[j++], "ins"); }
  while (i < n) push(x[i++], "del"); while (j < m) push(y[j++], "ins");
  return out;
}

/** Voice transcript to tidy notes: remove fillers, split into sentences, pull out lines that sound like actions. */
export function tidyVoice(raw: string): { notes: string[]; actions: string[]; hinglish: string[] } {
  const clean = raw.replace(/\b(um+|uh+|hmm+|erm|you know|i mean|matlab|haan|toh)\b,?\s*/gi, "").replace(/\s+/g, " ").trim();
  const sents = clean.replace(/\s+(?:and also|and then|also|then|next)\s+/gi, ". ").split(/(?<=[.!?])\s+/).map((s) => s.trim().replace(/\s+and$/i, "")).filter((s) => s.length > 3).map((s) => cap(s.replace(/[.!?]*$/, "") + "."));
  const actions = sents.filter((s) => /\b(call|email|message|pay|book|buy|prepare|finish|complete|meet|send)\b[^.]*\b(tomorrow|today|tonight|next week)\b|\b(need to|have to|must|should|remember to|don't forget|deadline|submit|by (mon|tue|wed|thu|fri|sat|sun|tomorrow|\d)|will (send|call|do|finish))\b/i.test(s));
  const hg = Array.from(new Set((clean.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => HINGLISH.has(w))));
  return { notes: sents, actions, hinglish: hg };
}

export type Field = { k: string; label: string; ph: string; long?: boolean };
export type Template = { id: string; name: string; blurb: string; fields: Field[]; make: (v: Record<string, string>) => string };
const f = (v: Record<string, string>, k: string, d: string) => (v[k]?.trim() ? v[k].trim() : `[${d}]`);
export const TEMPLATES: Template[] = [
  { id: "leave", name: "Leave application", blurb: "To a teacher, HOD or manager", fields: [{ k: "to", label: "To (designation)", ph: "The Head of Department" }, { k: "org", label: "Institute or office", ph: "Department of Management Studies" }, { k: "name", label: "Your name", ph: "Arsh" }, { k: "cls", label: "Class or role", ph: "BBA, Semester 3" }, { k: "from", label: "From date", ph: "18 December 2026" }, { k: "till", label: "Till date", ph: "20 December 2026" }, { k: "why", label: "Reason", ph: "a family function", long: true }],
    make: (v) => `To,\n${f(v, "to", "Designation")}\n${f(v, "org", "Institute")}\n\nSubject: Application for leave from ${f(v, "from", "date")} to ${f(v, "till", "date")}\n\nRespected Sir/Madam,\n\nI, ${f(v, "name", "Name")}, a student of ${f(v, "cls", "class")}, respectfully request leave from ${f(v, "from", "date")} to ${f(v, "till", "date")} due to ${f(v, "why", "reason")}.\n\nI will complete the work missed during this period. I would be grateful if you would kindly grant me leave for these days.\n\nThank you for your consideration.\n\nYours sincerely,\n${f(v, "name", "Name")}\n${f(v, "cls", "class")}` },
  { id: "late", name: "Late submission request", blurb: "Ask for more time on an assignment", fields: [{ k: "to", label: "To", ph: "Prof. Sharma" }, { k: "name", label: "Your name", ph: "Arsh" }, { k: "subject", label: "Subject", ph: "Marketing" }, { k: "what", label: "Assignment", ph: "case study report" }, { k: "due", label: "Original due date", ph: "18 December" }, { k: "new", label: "New date you can do", ph: "21 December" }, { k: "why", label: "Reason", ph: "illness", long: true }],
    make: (v) => `Dear ${f(v, "to", "Professor")},\n\nSubject: Request for extension: ${f(v, "subject", "subject")} ${f(v, "what", "assignment")}\n\nI am writing to request an extension for the ${f(v, "what", "assignment")} in ${f(v, "subject", "subject")}, due on ${f(v, "due", "date")}. I was unable to complete it on time because of ${f(v, "why", "reason")}.\n\nI can submit it by ${f(v, "new", "date")}. I would be grateful for your consideration.\n\nThank you for your time.\n\nRegards,\n${f(v, "name", "Name")}` },
  { id: "complaint", name: "Complaint letter", blurb: "Facility, service or billing issue", fields: [{ k: "to", label: "To", ph: "The Manager" }, { k: "org", label: "Organisation", ph: "Campus Canteen" }, { k: "name", label: "Your name", ph: "Arsh" }, { k: "issue", label: "What went wrong", ph: "the food served on 15 December was stale", long: true }, { k: "want", label: "What you want done", ph: "a refund and a check of food quality", long: true }],
    make: (v) => `To,\n${f(v, "to", "Recipient")}\n${f(v, "org", "Organisation")}\n\nSubject: Complaint regarding ${f(v, "issue", "the issue")}\n\nDear Sir/Madam,\n\nI am writing to bring to your attention that ${f(v, "issue", "the issue")}. This caused inconvenience and needs attention.\n\nI request that you take the following action: ${f(v, "want", "action")}. I would appreciate a reply at the earliest.\n\nThank you.\n\nYours faithfully,\n${f(v, "name", "Name")}` },
  { id: "intern", name: "Internship application", blurb: "Cover note to a company", fields: [{ k: "to", label: "To", ph: "The HR Manager" }, { k: "org", label: "Company", ph: "ABC Finance Pvt. Ltd." }, { k: "role", label: "Role", ph: "Finance intern" }, { k: "name", label: "Your name", ph: "Arsh" }, { k: "course", label: "Course", ph: "BBA (Business Administration and Finance)" }, { k: "skills", label: "Two or three strengths", ph: "financial statement analysis, Excel, clear writing", long: true }],
    make: (v) => `To,\n${f(v, "to", "Recipient")}\n${f(v, "org", "Company")}\n\nSubject: Application for the post of ${f(v, "role", "role")}\n\nDear Sir/Madam,\n\nI am ${f(v, "name", "Name")}, a student of ${f(v, "course", "course")}. I am writing to apply for the post of ${f(v, "role", "role")} at ${f(v, "org", "Company")}.\n\nMy strengths include ${f(v, "skills", "skills")}. I would welcome the chance to learn from your team and contribute to its work.\n\nMy resume is attached. Thank you for your time and consideration.\n\nYours sincerely,\n${f(v, "name", "Name")}` },
  { id: "thanks", name: "Thank-you / follow-up", blurb: "After a meeting or interview", fields: [{ k: "to", label: "To", ph: "Ms. Verma" }, { k: "name", label: "Your name", ph: "Arsh" }, { k: "what", label: "What you are thanking them for", ph: "the time you gave me yesterday", long: true }, { k: "next", label: "Next step you hope for", ph: "I look forward to hearing from you", long: true }],
    make: (v) => `Dear ${f(v, "to", "Name")},\n\nThank you for ${f(v, "what", "your time")}. I appreciated it.\n\n${f(v, "next", "I look forward to hearing from you")}.\n\nWarm regards,\n${f(v, "name", "Name")}` },
  { id: "cert", name: "Certificate request", blurb: "Bonafide, marksheet or no-dues", fields: [{ k: "to", label: "To", ph: "The Registrar" }, { k: "org", label: "Institute", ph: "ABC University" }, { k: "name", label: "Your name", ph: "Arsh" }, { k: "roll", label: "Roll or enrolment no.", ph: "BBA/23/001" }, { k: "cert", label: "Certificate needed", ph: "bonafide certificate" }, { k: "why", label: "Why you need it", ph: "a bank account application", long: true }],
    make: (v) => `To,\n${f(v, "to", "Recipient")}\n${f(v, "org", "Institute")}\n\nSubject: Request for ${f(v, "cert", "certificate")}\n\nRespected Sir/Madam,\n\nI, ${f(v, "name", "Name")} (Roll no. ${f(v, "roll", "number")}), request you to issue a ${f(v, "cert", "certificate")}. I need it for ${f(v, "why", "reason")}.\n\nI will be thankful for your help.\n\nYours sincerely,\n${f(v, "name", "Name")}` },
];

export const SAMPLE_IN = "sir i am not able to come tmrw bcoz i am having fever since 2 days pls grant me leave i will submit the assignment asap thx";
/** Hand-written example outputs for the sample text, one per tone. Labelled as samples in the UI: they were not generated from your input. */
export const SAMPLE_OUT: Record<Tone, string> = {
  formal: "Respected Sir,\n\nI am unable to attend tomorrow because I have had a fever for the past two days. I request you to kindly grant me leave. I will submit the assignment at the earliest.\n\nThank you.",
  corporate: "Dear Sir,\n\nI will be unable to attend tomorrow as I have been unwell with a fever for two days. Kindly approve my leave. I will submit the assignment at the earliest.\n\nThank you.",
  polite: "Respected Sir,\n\nI am sorry to inform you that I will not be able to come tomorrow, as I have had a fever for two days. Could you please grant me leave? I will submit the assignment as soon as I can.\n\nThank you for your understanding.",
  short: "Sir, I have had a fever for two days and cannot attend tomorrow. Please grant leave. I will submit the assignment soon. Thank you.",
  friendly: "Hi Sir,\n\nI have had a fever for two days, so I can't make it tomorrow. Could I please take the day off? I'll hand in the assignment as soon as I'm better.\n\nThanks!",
  email: "Subject: Leave request for tomorrow (fever)\n\nDear Sir,\n\nI have had a fever for the past two days and will not be able to attend tomorrow. I request you to grant me leave. I will submit the assignment at the earliest.\n\nRegards,\n[Your name]",
};
