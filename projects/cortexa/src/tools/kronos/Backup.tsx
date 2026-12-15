import { useRef, useState } from "react";
import { sfx } from "../../lib/audio";

const PREFIX = "axiom-kronos-";

/** Save every Kronos item kept in this browser to one JSON file, or restore from one. Replaces what is here on restore. */
export function Backup() {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const file = useRef<HTMLInputElement>(null);

  const keys = () => { const k: string[] = []; try { for (let i = 0; i < localStorage.length; i++) { const x = localStorage.key(i); if (x?.startsWith(PREFIX)) k.push(x); } } catch { /* blocked */ } return k; };
  const save = () => {
    const data: Record<string, string> = {};
    for (const k of keys()) { const v = localStorage.getItem(k); if (v !== null) data[k] = v; }
    const blob = new Blob([JSON.stringify({ app: "axiom-kronos", version: 1, savedAt: new Date().toISOString(), data })], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `kronos-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    sfx.kChime(0.9); setMsg(`Saved ${Object.keys(data).length} data sets (${Math.round(blob.size / 1024)} KB).`);
  };
  const restore = async (f: File) => {
    try {
      const j = JSON.parse(await f.text()) as { app?: string; data?: Record<string, unknown> };
      if (j.app !== "axiom-kronos" || !j.data || typeof j.data !== "object") throw new Error("not a Kronos backup");
      const ok = Object.entries(j.data).filter(([k, v]) => k.startsWith(PREFIX) && typeof v === "string") as [string, string][];
      if (!ok.length) throw new Error("the file holds no Kronos data");
      for (const [k, v] of ok) JSON.parse(v); // every value must itself be valid JSON before anything is overwritten
      (window as unknown as { __axiomRestoring?: boolean }).__axiomRestoring = true;
      for (const k of keys()) localStorage.removeItem(k);
      for (const [k, v] of ok) localStorage.setItem(k, v);
      setMsg("Restored. Reloading…"); setTimeout(() => location.reload(), 500);
    } catch (e) { setMsg(`Could not restore: ${e instanceof Error ? e.message : "unreadable file"}. Nothing was changed.`); }
  };

  return (
    <div className="kr-bk">
      <button className="kr-mute" aria-expanded={open} onClick={() => { sfx.kTick(true); setOpen((v) => !v); setMsg(""); }}>Backup</button>
      {open && (
        <div className="kr-bk-pop" role="dialog" aria-label="Backup and restore">
          <p><b>Your Kronos data lives in this browser only.</b> Clearing site data erases it. Save a file now and then.</p>
          <div className="kr-bk-row">
            <button className="kr-btn brass" onClick={save}>Save backup</button>
            <button className="kr-btn" onClick={() => file.current?.click()}>Restore…</button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void restore(f); }} />
          </div>
          <p className="kr-fine">Restore replaces everything Kronos currently holds here.</p>
          {msg && <p className="kr-bk-msg" role="status">{msg}</p>}
        </div>
      )}
    </div>
  );
}
