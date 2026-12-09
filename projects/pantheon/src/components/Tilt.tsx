import { useRef, type ReactNode } from "react";
import { prefersReduced } from "../motion/tokens";

/**
 * 3D tilt on hover — the card leans toward the pointer and a specular sheen
 * follows it. Pure transform + one gradient position write; no re-render.
 */
export function Tilt({
  children,
  max = 7,
  className,
  onClick,
  label,
  onEnter,
}: {
  children: ReactNode;
  max?: number;
  className?: string;
  onClick?: () => void;
  label?: string;
  onEnter?: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);

  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || prefersReduced()) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--ry", `${(px - 0.5) * max * 2}deg`);
    el.style.setProperty("--rx", `${(0.5 - py) * max * 2}deg`);
    el.style.setProperty("--mx", `${px * 100}%`);
    el.style.setProperty("--my", `${py * 100}%`);
  };
  const leave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--rx", "0deg");
  };

  return (
    <button
      ref={ref}
      className={`tilt ${className ?? ""}`}
      onPointerMove={move}
      onPointerEnter={onEnter}
      onPointerLeave={leave}
      onClick={onClick}
      aria-label={label}
    >
      {children}
    </button>
  );
}
