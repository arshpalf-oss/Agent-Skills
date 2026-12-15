import { useState } from "react";
import { sfx } from "../../lib/audio";
import { Diagrams } from "./Diagrams";
import { NotesBook } from "./NotesBook";
import { useNotes } from "./notesStore";
import { Whiteboard } from "./Whiteboard";

type Mode = "book" | "board" | "diagram";
const MODES: [Mode, string][] = [["book", "Notebook"], ["board", "Whiteboard"], ["diagram", "Diagrams"]];

/** Notes: a notebook that opens and turns pages, a whiteboard and a diagram editor. All stored locally. */
export function Notes() {
  const [d, patch] = useNotes();
  const [mode, setMode] = useState<Mode>("book");
  const [open, setOpen] = useState(false);
  return (
    <div className="nt-wrap">
      <header className="nt-head">
        <div><p className="kr-eyebrow">Notes</p><h2>Write it, sketch it, map it</h2></div>
        <div className="kr-seg" role="radiogroup" aria-label="Notes mode">
          {MODES.map(([id, t]) => <button key={id} role="radio" aria-checked={mode === id} className={mode === id ? "on" : ""} onClick={() => { sfx.kClunk(true); setMode(id); }}>{t}</button>)}
        </div>
      </header>
      {mode === "book" && <NotesBook pages={d.pages} leaf={d.leaf} open={open} onOpen={setOpen} onPages={(pages) => patch({ pages })} onLeaf={(leaf) => patch({ leaf })} />}
      {mode === "board" && <Whiteboard board={d.board} onBoard={(board) => patch({ board })} />}
      {mode === "diagram" && <Diagrams diagram={d.diagram} onDiagram={(diagram) => patch({ diagram })} />}
    </div>
  );
}
