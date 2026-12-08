import type { CSSProperties, ReactNode } from "react";

export function Panel({
  children,
  head,
  right,
  corners = false,
  flush = false,
  soft = false,
  className = "",
  style,
}: {
  children?: ReactNode;
  head?: ReactNode;
  right?: ReactNode;
  corners?: boolean;
  flush?: boolean;
  soft?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <section className={`panel ${soft ? "panel--soft" : ""} ${className}`} style={style}>
      {corners && (
        <i aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </i>
      )}
      {head !== undefined && (
        <header className="panel-head">
          <span className="panel-head__title">{head}</span>
          <span className="panel-head__spacer" />
          {right}
        </header>
      )}
      <div className={flush ? "panel-body--flush" : "panel-body"}>{children}</div>
    </section>
  );
}

export function Micro({ children, bright = false }: { children: ReactNode; bright?: boolean }) {
  return <div className={`micro ${bright ? "micro--bright" : ""}`}>{children}</div>;
}

export function Chip({
  children,
  tone,
  accent,
}: {
  children: ReactNode;
  tone?: "ok" | "warn" | "bad" | "accent";
  accent?: string;
}) {
  const cls = tone ? `chip chip--${tone}` : "chip";
  return (
    <span className={cls} style={accent ? { color: accent, borderColor: `${accent}55`, background: `${accent}14` } : undefined}>
      {children}
    </span>
  );
}

export function Meter({ value, tone }: { value: number; tone?: "ok" | "warn" | "bad" }) {
  return (
    <div className={`meter ${tone ? `meter--${tone}` : ""}`} role="presentation">
      <div className="meter__fill" style={{ width: `${Math.max(2, Math.min(100, value * 100))}%` }} />
    </div>
  );
}

export function Sparkline({ data, accent }: { data: number[]; accent?: string }) {
  const max = Math.max(...data, 1);
  return (
    <div className="spark" style={accent ? ({ ["--accent" as string]: accent } as CSSProperties) : undefined}>
      {data.map((v, i) => (
        <i key={i} style={{ height: `${(v / max) * 100}%`, opacity: 0.35 + (i / data.length) * 0.65 }} />
      ))}
    </div>
  );
}

export function Stat({
  label,
  value,
  unit,
  sub,
  accent,
}: {
  label: string;
  value: string;
  unit?: string;
  sub?: string;
  accent?: string;
}) {
  return (
    <div className="col gap-4">
      <Micro>{label}</Micro>
      <div className="hero-stat__v" style={accent ? { color: accent } : undefined}>
        {value}
        {unit && <small>{unit}</small>}
      </div>
      {sub && <div style={{ fontSize: 11, color: "var(--ink-faint)" }}>{sub}</div>}
    </div>
  );
}

export function KeyCap({ children }: { children: ReactNode }) {
  return <span className="kbd">{children}</span>;
}

export function Divider({ label }: { label?: string }) {
  if (!label) return <hr className="hr" style={{ margin: "12px 0" }} />;
  return (
    <div className="row gap-10" style={{ margin: "14px 0" }}>
      <span className="micro">{label}</span>
      <span style={{ flex: 1, height: 1, background: "var(--line)" }} />
    </div>
  );
}

/** 01 / 02 / 03 gutter marker, from the `number-details` skill. */
export function Num({ n }: { n: number | string }) {
  return <span className="num" style={{ fontSize: 9, color: "var(--ink-ghost)", letterSpacing: "0.1em" }}>
    {String(n).padStart(2, "0")}
  </span>;
}
