import { useEffect, useRef } from "react";
import { prefersReduced } from "../motion/tokens";

/**
 * Word/letter reveal done in CSS: one class flip on the container, per-unit delays
 * through a custom property. No per-frame JS, no layout thrash, and it stays
 * readable with reduced motion.
 */
export function SplitText({
  text,
  mode = "words",
  delay = 0,
  stagger = 0.045,
  className,
  as = "span",
}: {
  text: string;
  mode?: "words" | "chars";
  delay?: number;
  stagger?: number;
  className?: string;
  as?: "span" | "div";
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReduced()) {
      el.classList.add("is-in");
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add("is-in");
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const units =
    mode === "chars"
      ? text.split("").map((c, i) => ({ c: c === " " ? "\u00a0" : c, i }))
      : text.split(" ").map((w, i) => ({ c: w, i }));

  const Tag = as as "span";
  return (
    <Tag ref={ref as React.RefObject<HTMLSpanElement>} className={`split ${className ?? ""}`}>
      {units.map(({ c, i }) => (
        <span key={i} className="split__u" style={{ "--d": `${delay + i * stagger}s` } as React.CSSProperties}>
          {c}
          {mode === "words" && i < units.length - 1 ? "\u00a0" : ""}
        </span>
      ))}
    </Tag>
  );
}
