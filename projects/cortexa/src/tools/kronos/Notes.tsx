import { useEffect, useRef, useState } from "react";
import { sfx } from "../../lib/audio";
import { Diagrams } from "./Diagrams";
import { NotesBook } from "./NotesBook";
import { leafOfPage, useNotes } from "./notesStore";
import { useFs } from "./useFs";
import { Whiteboard } from "./Whiteboard";

type Mode = "book" | "board" | "diagram";
const MODES: [Mode, string][] = [["book", "Notebook"], ["board", "Whiteboard"], ["diagram", "Diagrams"]];
export type NotesJump = { page: number; n: number };

/** Notes: a notebook that opens and turns pages, whiteboards and a diagram editor. Autosaved locally; full screen for all three. */
export function Notes({ date, jump, onDay }: { date: string; jump: NotesJump | null; onDay: (date: string) => void }) {
  const [d, patch, save] = useNotes();
  const [mode, setMode] = useState<Mode>("book");
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const { fs, toggle } = useFs(wrap);
  const time = new Date(save.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  // arriving from the Day tab: close-up on the linked page, cover opens, spread turns to it
  useEffect(() => {
    if (!jump) return;
    setMode("book"); patch({ leaf: leafOfPage(jump.page) });
    const t = setTimeout(() => setOpen(true), 350);
    return () => clearTimeout(t);
  }, [jump, patch]);

  return (
    <div ref={wrap} className={`nt-wrap ${fs ? "fs" : ""}`}>
      <header className="nt-head">
        <div><p className="kr-eyebrow">Notes</p><h2>Write it, sketch it, map it</h2></div>
        <div className="nt-right">
          <span className={`nt-save ${save.state}`} role="status" aria-live="polite">{save.state === "saving" ? "Saving…" : save.state === "error" ? "Not saved: browser storage is full or blocked" : `Autosaved ${time}`}</span>
          <div className="kr-seg" role="radiogroup" aria-label="Notes mode">
            {MODES.map(([id, t]) => <button key={id} role="radio" aria-checked={mode === id} className={mode === id ? "on" : ""} onClick={() => { sfx.kClunk(true); setMode(id); }}>{t}</button>)}
          </div>
          <button className="kr-btn nt-fsb" aria-pressed={fs} onClick={() => { sfx.kClunk(true); toggle(); }}>{fs ? "Exit full screen" : "Full screen"}</button>
        </div>
      </header>
      {mode === "book" && <NotesBook pages={d.pages} imgs={d.pageImgs} links={d.links} diagram={d.diagram} leaf={d.leaf} date={date} open={open} flash={jump} onOpen={setOpen}
        onPages={(pages) => patch({ pages })} onImgs={(pageImgs) => patch({ pageImgs })} onLinks={(links) => patch({ links })} onLeaf={(leaf) => patch({ leaf })} onDay={onDay} />}
      {mode === "board" && <Whiteboard boards={d.boards} boardId={d.boardId} onBoards={(boards) => patch({ boards })} onBoardId={(boardId) => patch({ boardId })} />}
      {mode === "diagram" && <Diagrams diagram={d.diagram} onDiagram={(diagram) => patch({ diagram })} />}
    </div>
  );
}
