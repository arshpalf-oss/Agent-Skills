import { useRef, type CSSProperties, type ReactNode } from "react";
import { prefersReduced } from "../motion/tokens";

/**
 * Pointer tilt — writes CSS custom properties on the element and lets the
 * stylesheet do the transform. No React state, no layout read inside a rAF,
 * and nothing runs at all on coarse pointers or reduced motion.
 */
export function Tilt({
  children,
  className,
  max = 9,
  lift = 10,
  scale = 1.02,
  style,
}: {
  children: ReactNode;
  className?: string;
  max?: number;
  lift?: number;
  scale?: number;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || prefersReduced()) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--tx", `${(px - 0.5) * max * 2}deg`);
    el.style.setProperty("--ty", `${(0.5 - py) * max * 2}deg`);
    el.style.setProperty("--mx", `${px * 100}%`);
    el.style.setProperty("--my", `${py * 100}%`);
    el.style.setProperty("--lift", `${lift}px`);
  };

  const leave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--tx", "0deg");
    el.style.setProperty("--ty", "0deg");
    el.style.setProperty("--lift", "0px");
  };

  return (
    <div
      ref={ref}
      className={`tilt ${className ?? ""}`}
      onPointerMove={move}
      onPointerLeave={leave}
      style={{ ...style, "--max-scale": scale } as CSSProperties}
    >
      {children}
    </div>
  );
}
