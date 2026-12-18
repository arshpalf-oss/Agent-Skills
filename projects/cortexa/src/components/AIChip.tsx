import "./ai.css";
import { aiReady, useAI } from "../lib/ai";
import type { Task } from "../lib/ai";

export const openAI = () => dispatchEvent(new Event("axiom-ai-open"));
/** Small status pill for a tool header: shows whether AI is on for that tool and opens the channels screen. */
export function AIChip({ task, className = "" }: { task: Task; className?: string }) {
  const s = useAI(); const on = aiReady(task, s);
  return <button type="button" className={`ai-chip ${on ? "on" : ""} ${className}`} onClick={openAI} aria-label={on ? "AI is on for this tool. Open AI channels" : "AI is off for this tool. Open AI channels"} title={on ? "AI on" : "Rules only. Click to set up AI"}><i />{on ? "AI on" : "AI off"}</button>;
}
