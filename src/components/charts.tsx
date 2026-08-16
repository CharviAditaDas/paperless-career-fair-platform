import { cn } from "@/lib/utils";

/**
 * Charts are hand-drawn SVG rather than a charting dependency: the shapes here
 * are simple, and this keeps the client bundle free of a 100 kB library for
 * four visualisations.
 */

export function BarChart({
  data,
  height = 160,
  accent = "var(--color-brand)",
  valueSuffix = "",
}: {
  data: { label: string; value: number }[];
  height?: number;
  accent?: string;
  valueSuffix?: string;
}) {
  if (data.length === 0) {
    return <EmptyChart message="No activity recorded yet." />;
  }
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <div>
      <div
        className="flex items-end gap-1.5"
        style={{ height }}
        role="img"
        aria-label={data.map((d) => `${d.label}: ${d.value}`).join(", ")}
      >
        {data.map((d) => (
          <div key={d.label} className="flex-1 min-w-0 flex flex-col justify-end items-center group">
            <span className="numeric mb-1.5 text-[11px] text-[var(--color-muted)] opacity-0 group-hover:opacity-100 transition-opacity">
              {d.value}
              {valueSuffix}
            </span>
            <div
              className="w-full rounded-t-[3px] transition-[filter] group-hover:brightness-95"
              style={{
                height: `${Math.max((d.value / max) * 100, 2)}%`,
                background: accent,
                minHeight: 3,
              }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-1.5 border-t border-[var(--color-line)] pt-2">
        {data.map((d) => (
          <span
            key={d.label}
            className="flex-1 min-w-0 truncate text-center text-[10px] text-[var(--color-faint)] font-mono"
          >
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function AreaChart({
  data,
  height = 170,
}: {
  data: { label: string; value: number }[];
  height?: number;
}) {
  if (data.length < 2) {
    return <EmptyChart message="Not enough registration history to plot a trend yet." />;
  }

  const w = 600;
  const h = height;
  const pad = { t: 12, r: 4, b: 4, l: 4 };
  const max = Math.max(...data.map((d) => d.value), 1);
  const stepX = (w - pad.l - pad.r) / (data.length - 1);

  const pts = data.map((d, i) => ({
    x: pad.l + i * stepX,
    y: pad.t + (1 - d.value / max) * (h - pad.t - pad.b),
  }));

  const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area = `${line} L${pts[pts.length - 1]!.x.toFixed(1)},${h} L${pts[0]!.x.toFixed(1)},${h} Z`;

  return (
    <div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full"
        style={{ height }}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Cumulative registrations reaching ${data[data.length - 1]!.value}`}
      >
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-brand)" stopOpacity="0.16" />
            <stop offset="100%" stopColor="var(--color-brand)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#areaFill)" />
        <path
          d={line}
          fill="none"
          stroke="var(--color-brand)"
          strokeWidth="1.75"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
        />
        <circle
          cx={pts[pts.length - 1]!.x}
          cy={pts[pts.length - 1]!.y}
          r="3"
          fill="var(--color-brand)"
        />
      </svg>
      <div className="mt-1.5 flex justify-between border-t border-[var(--color-line)] pt-2 text-[10px] font-mono text-[var(--color-faint)]">
        <span>{data[0]!.label}</span>
        <span>{data[data.length - 1]!.label}</span>
      </div>
    </div>
  );
}

export function DistributionBar({
  segments,
}: {
  segments: { label: string; value: number; color: string }[];
}) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  if (total === 0) return <EmptyChart message="No candidates have been staged yet." />;

  return (
    <div>
      <div
        className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-sunken)]"
        role="img"
        aria-label={segments.map((s) => `${s.label}: ${s.value}`).join(", ")}
      >
        {segments
          .filter((s) => s.value > 0)
          .map((s) => (
            <div
              key={s.label}
              style={{ width: `${(s.value / total) * 100}%`, background: s.color }}
              title={`${s.label}: ${s.value}`}
            />
          ))}
      </div>
      <ul className="mt-4 space-y-2">
        {segments
          .filter((s) => s.value > 0)
          .map((s) => (
            <li key={s.label} className="flex items-center gap-2.5 text-[13px]">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ background: s.color }}
                aria-hidden="true"
              />
              <span className="flex-1 text-[var(--color-ink-soft)]">{s.label}</span>
              <span className="numeric text-[var(--color-muted)]">{s.value}</span>
              <span className="numeric w-10 text-right text-[var(--color-faint)]">
                {Math.round((s.value / total) * 100)}%
              </span>
            </li>
          ))}
      </ul>
    </div>
  );
}

export function RankedBars({
  rows,
  accent = "var(--color-brand)",
}: {
  rows: { label: string; sub?: string; value: number; secondary?: number }[];
  accent?: string;
}) {
  if (rows.length === 0) return <EmptyChart message="No engagement recorded at this fair yet." />;
  const max = Math.max(...rows.map((r) => r.value), 1);

  return (
    <ul className="space-y-3.5">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-[13.5px] font-medium">{r.label}</span>
            <span className="numeric shrink-0 text-[13px] text-[var(--color-ink-soft)]">
              {r.value}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-sunken)]">
            <div
              className="h-full rounded-full"
              style={{ width: `${(r.value / max) * 100}%`, background: accent }}
            />
          </div>
          {(r.sub || r.secondary !== undefined) && (
            <p className="mt-1 text-[11.5px] text-[var(--color-faint)]">
              {r.sub}
              {r.secondary !== undefined && (
                <>
                  {r.sub ? " · " : ""}
                  <span className="numeric">{r.secondary}</span> shortlisted
                </>
              )}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

export function Gauge({
  value,
  total,
  label,
  className,
}: {
  value: number;
  total: number;
  label: string;
  className?: string;
}) {
  const p = total > 0 ? value / total : 0;
  const r = 44;
  const c = 2 * Math.PI * r;

  return (
    <div className={cn("flex items-center gap-5", className)}>
      <svg width="104" height="104" viewBox="0 0 104 104" role="img" aria-label={`${label}: ${Math.round(p * 100)}%`}>
        <circle cx="52" cy="52" r={r} fill="none" stroke="var(--color-sunken)" strokeWidth="9" />
        <circle
          cx="52"
          cy="52"
          r={r}
          fill="none"
          stroke="var(--color-brand)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${c * p} ${c}`}
          transform="rotate(-90 52 52)"
        />
        <text
          x="52"
          y="52"
          textAnchor="middle"
          dominantBaseline="central"
          className="numeric"
          fontSize="20"
          fontWeight="600"
          fill="var(--color-ink)"
        >
          {Math.round(p * 100)}%
        </text>
      </svg>
      <div>
        <p className="eyebrow">{label}</p>
        <p className="numeric mt-1.5 text-[22px] font-semibold tracking-[-0.03em]">
          {value}
          <span className="text-[var(--color-faint)] font-normal"> / {total}</span>
        </p>
      </div>
    </div>
  );
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="grid h-[140px] place-items-center rounded-[var(--radius-sm)] border border-dashed border-[var(--color-line-strong)]">
      <p className="px-6 text-center text-[12.5px] text-[var(--color-muted)]">{message}</p>
    </div>
  );
}
