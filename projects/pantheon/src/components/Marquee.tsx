import type { CSSProperties, ReactNode } from "react";

/**
 * A continuous ticker. The track is duplicated once and translated by exactly
 * half its width, so the loop is seamless with one composited transform and
 * no JavaScript. Hovering slows it; the row is also clickable.
 */
export function Marquee({
  items,
  reverse = false,
  speed = 46,
  className,
  onPick,
  children,
}: {
  items: string[];
  reverse?: boolean;
  speed?: number;
  className?: string;
  onPick?: (item: string) => void;
  children?: ReactNode;
}) {
  const row = (
    <span className="mq__row" role={onPick ? "presentation" : undefined}>
      {items.map((it, i) => (
        <span className="mq__item" key={`${it}-${i}`}>
          <button
            type="button"
            className="mq__word"
            onClick={onPick ? () => onPick(it) : undefined}
            tabIndex={onPick ? 0 : -1}
          >
            {it}
          </button>
          <i className="mq__sep" aria-hidden="true">
            ✦
          </i>
        </span>
      ))}
    </span>
  );

  return (
    <div className={`mq ${reverse ? "mq--rev" : ""} ${className ?? ""}`} style={{ "--mq-dur": `${speed}s` } as CSSProperties}>
      <div className="mq__track">
        {row}
        {row}
      </div>
      {children}
    </div>
  );
}
