import { useEffect, useRef } from "react";
import gsap from "gsap";
import { sfx } from "../../lib/audio";
import { KIND_LABEL, dueLabel, daysBetween, type Task } from "./data";

export function dueSoon(tasks: Task[], today: string) {
  return tasks.filter((t) => t.remind && !t.done && t.date && daysBetween(today, t.date) <= 3).sort((a, b) => (a.date! + (a.time ?? "")).localeCompare(b.date! + (b.time ?? "")));
}

type Props = { tasks: Task[]; today: string; onClose: () => void; onOpen: (id: string) => void };
export function Reminders({ tasks, today, onClose, onOpen }: Props) {
  const ref = useRef<HTMLElement>(null);
  const list = dueSoon(tasks, today);
  useEffect(() => {
    gsap.fromTo(ref.current, { xPercent: 105 }, { xPercent: 0, duration: 0.55, ease: "power4.out" });
    gsap.fromTo(".kr-rem li", { opacity: 0, x: 24 }, { opacity: 1, x: 0, stagger: 0.05, duration: 0.45, delay: 0.2, ease: "power2.out" });
    sfx.kWind(4);
    ref.current?.focus();
  }, []);
  return (
    <>
      <div className="kr-scrim" onClick={onClose} />
      <aside className="kr-rem" ref={ref} tabIndex={-1} aria-label="Reminders">
        <button className="kr-x" onClick={onClose} aria-label="Close reminders">×</button>
        <p className="kr-eyebrow">Reminders</p>
        <h2>Coming up</h2>
        <p className="kr-sub">Shown here and as a chime while Axiom is open. Nothing is sent outside the app.</p>
        <ul>
          {list.map((t) => (
            <li key={t.id} className={daysBetween(today, t.date!) < 0 ? "late" : ""} onClick={() => { onClose(); onOpen(t.id); }}>
              <span className={`kr-kind k-${t.kind}`}>{KIND_LABEL[t.kind]}</span>
              <b>{t.title}</b>
              <small>{dueLabel(t.date!, today)}{t.time ? ` · ${t.time}` : ""}</small>
            </li>
          ))}
        </ul>
        {list.length === 0 && <p className="kr-empty">Nothing due in the next three days.</p>}
      </aside>
    </>
  );
}
