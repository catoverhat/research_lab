import { cx } from "class-variance-authority";
import { num, signed as signedNum } from "@/shared/format";
import { chartColors as c } from "./palette";

export type DotRow = {
  label: string;
  value: number;
  min: number;
  max: number;
  reference: number | null;
};

/**
 * Scores on a fixed scale, one row per attribute: the mean as a dot, its range (min-max) as a
 * thin line and, with a reference, a dumbbell from the reference to this run ("before -> after").
 * A tick on every whole point; the neutral point, if any, is a stronger line.
 * Server-rendered SVG: prints as is. Native <title> tooltips on hover; the table next to it is the full twin.
 */
export function DotScale({
  rows,
  referenceLabel,
  caption,
  domain: [lo, hi],
  center,
  centerLabel,
  signed,
}: {
  rows: DotRow[];
  referenceLabel?: string;
  caption: string;
  /** Lowest and highest point of the scale. */
  domain: readonly [number, number];
  /** The neutral point (neither liked nor disliked; just right). */
  center?: number;
  /** The tick at the neutral point, in words ("Justo"). */
  centerLabel?: string;
  /** Values keep their sign ("+1"): distances from an ideal. */
  signed?: boolean;
}) {
  const format = (v: number) => (signed ? signedNum(v, 1) : num(v, 1));
  const tickLabel = (v: number) =>
    v === center && centerLabel ? centerLabel : format(v);
  const rowH = 40,
    axisH = 26;
  const H = rows.length * rowH + axisH;
  const ticks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const hasReference = rows.some((r) => r.reference != null);
  const summary = (r: DotRow) =>
    `${r.label}: media ${format(r.value)} (de ${format(r.min)} a ${format(r.max)})${r.reference != null ? `, referencia ${format(r.reference)}` : ""}`;

  // The SVG scales with its width: one geometry per screen size keeps the labels at 12-13px (the
  // 640-wide one would shrink them by half on a phone). The hidden one is out of the a11y tree.
  // One image for assistive tech: its label reads every row (children of role=img are not reachable).
  const plot = (W: number, L: number, R: number, className: string) => {
    const x = (v: number) => L + ((v - lo) / (hi - lo)) * (W - L - R);
    return (
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={cx("w-full", className)}
        role="img"
        aria-label={`${caption}. ${rows.map(summary).join("; ")}.`}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={x(t)}
              x2={x(t)}
              y1={0}
              y2={H - axisH}
              stroke={t === center ? c.axis : c.grid}
              strokeWidth={t === center ? 1.5 : 1}
            />
            <text
              x={x(t)}
              y={H - 8}
              textAnchor="middle"
              fontSize={11}
              fill={c.inkSecondary}
              className="tabular-nums"
            >
              {tickLabel(t)}
            </text>
          </g>
        ))}
        {rows.map((r, i) => {
          const y = i * rowH + rowH / 2;
          return (
            <g key={r.label}>
              {/* Mouse hover tooltip over the whole row. */}
              <title>{summary(r)}</title>
              <rect
                x={0}
                y={y - rowH / 2}
                width={W}
                height={rowH}
                fill="transparent"
              />
              <text
                x={L - 10}
                y={y + 4}
                textAnchor="end"
                fontSize={13}
                fill={c.ink}
              >
                {r.label}
              </text>
              {r.max > r.min && (
                <line
                  x1={x(r.min)}
                  x2={x(r.max)}
                  y1={y}
                  y2={y}
                  stroke={c.axis}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              )}
              {/* Reference: a hollow dot of the same hue, told apart by shape (also in print). */}
              {r.reference != null && (
                <>
                  <line
                    x1={x(r.reference)}
                    x2={x(r.value)}
                    y1={y}
                    y2={y}
                    stroke={c.series[0]}
                    strokeWidth={2}
                  />
                  <circle
                    cx={x(r.reference)}
                    cy={y}
                    r={5}
                    fill={c.surface}
                    stroke={c.series[0]}
                    strokeWidth={2}
                  />
                </>
              )}
              <circle
                cx={x(r.value)}
                cy={y}
                r={6}
                fill={c.series[0]}
                stroke={c.surface}
                strokeWidth={2}
              />
              <text
                x={W - R + 10}
                y={y + 4}
                fontSize={13}
                fontWeight={600}
                fill={c.ink}
                className="tabular-nums"
              >
                {format(r.value)}
              </text>
            </g>
          );
        })}
      </svg>
    );
  };

  return (
    <figure className="space-y-2">
      <figcaption className="text-sm text-on-surface-variant">
        {caption}
      </figcaption>
      {hasReference && (
        <p
          className="flex flex-wrap gap-4 text-sm text-on-surface-variant"
          aria-hidden="true"
        >
          <span className="inline-flex items-center gap-1.5">
            <svg width="12" height="12" aria-hidden="true">
              <circle cx="6" cy="6" r="5" fill={c.series[0]} />
            </svg>
            Este experimento
          </span>
          <span className="inline-flex items-center gap-1.5">
            <svg width="12" height="12" aria-hidden="true">
              <circle
                cx="6"
                cy="6"
                r="4"
                fill={c.surface}
                stroke={c.series[0]}
                strokeWidth={2}
              />
            </svg>
            Referencia{referenceLabel && `: ${referenceLabel}`}
          </span>
        </p>
      )}
      {plot(300, 84, 36, "sm:hidden")}
      {plot(640, 130, 48, "hidden sm:block")}
    </figure>
  );
}
