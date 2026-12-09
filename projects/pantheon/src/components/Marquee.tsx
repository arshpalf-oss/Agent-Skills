import { useEffect, useRef } from "react";

/** An endless track that stops itself when it leaves the viewport. */
export function Marquee({
  children,
  speed = 38,
  reverse = false,
  className,
}: {
  children: React.ReactNode;
  speed?: number;
  reverse?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => el.classList.toggle("is-offscreen", !e.isIntersecting),
      { rootMargin: "80px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={`marquee ${reverse ? "marquee--rev" : ""} ${className ?? ""}`}>
      <div className="marquee__track" style={{ animationDuration: `${speed}s` }}>
        <span className="marquee__seq">{children}</span>
        <span className="marquee__seq" aria-hidden="true">{children}</span>
      </div>
    </div>
  );
}
