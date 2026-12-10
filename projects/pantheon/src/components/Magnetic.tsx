import { useRef, type ReactNode } from "react";
import { prefersReduced } from "../motion/tokens";

/**
 * Magnetic pull — the element leans toward the pointer and springs back on leave.
 * Writes one transform per pointer move (no React state, no layout reads in the loop).
 */
export function Magnetic({
  children,
  strength = 0.28,
  pull = 10,
  className,
  onClick,
  as = "span",
}: {
  children: ReactNode;
  strength?: number;
  pull?: number;
  className?: string;
  onClick?: () => void;
  as?: "span" | "div";
}) {
  const ref = useRef<HTMLElement>(null);

  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || prefersReduced()) return;
    const r = el.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) * strength;
    const dy = (e.clientY - (r.top + r.height / 2)) * strength;
    el.style.transform = `translate3d(${Math.max(-pull, Math.min(pull, dx))}px, ${Math.max(
      -pull,
      Math.min(pull, dy),
    )}px, 0)`;
  };
  const leave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = "translate3d(0,0,0)";
  };

  const Tag = as as "span";
  return (
    <Tag
      ref={ref as React.RefObject<HTMLSpanElement>}
      className={`magnetic ${className ?? ""}`}
      onPointerMove={move}
      onPointerLeave={leave}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } } : undefined}
    >
      {children}
    </Tag>
  );
}
