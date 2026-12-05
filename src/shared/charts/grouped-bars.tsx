"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { num, signed as signedNum } from "@/shared/format";
import { chartColors as c, maxSeries } from "./palette";
import { ChartTooltip } from "./tooltip";

/**
 * Categories (rows) compared across up to four series, as horizontal grouped bars on one scale.
 * Series keep their color by position in `series` (the caller keeps that order stable).
 * Bars grow from `origin`: on a two-sided scale, its neutral point (they then point both ways).
 */
export function GroupedBars({
  rows,
  series,
  caption,
  domain: [lo, hi],
  origin = lo,
  originLabel,
  signed,
}: {
  rows: Record<string, string | number | null>[];
  series: { key: string; label: string }[];
  caption: string;
  /** Lowest and highest point of the scale; a tick on every whole point. */
  domain: readonly [number, number];
  origin?: number;
  /** The tick at the origin, in words ("Justo"). */
  originLabel?: string;
  /** Values keep their sign ("+1"): distances from an ideal. */
  signed?: boolean;
}) {
  const shown = series.slice(0, maxSeries);
  const height = rows.length * (shown.length * 14 + 22) + 64;
  const format = (v: number) => (signed ? signedNum(v, 1) : num(v, 1));
  const tickLabel = (v: number) =>
    v === origin && originLabel ? originLabel : format(v);
  // Recharts grows bars from 0, so values are drawn as distances from the origin and labelled back.
  const data = rows.map((r) =>
    Object.fromEntries(
      Object.entries(r).map(([k, v]) => [
        k,
        typeof v === "number" ? v - origin : v,
      ]),
    ),
  );
  return (
    <figure className="space-y-2">
      <figcaption className="text-sm text-on-surface-variant">
        {caption}
      </figcaption>
      <div style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            barGap={2}
            margin={{ top: 4, right: 24, bottom: 4, left: 8 }}
          >
            <CartesianGrid stroke={c.grid} horizontal={false} />
            <XAxis
              type="number"
              domain={[lo - origin, hi - origin]}
              ticks={Array.from(
                { length: hi - lo + 1 },
                (_, i) => lo + i - origin,
              )}
              tickFormatter={(t: number) => tickLabel(t + origin)}
              stroke={c.axis}
              tick={{ fill: c.inkSecondary, fontSize: 11 }}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={110}
              stroke={c.axis}
              tick={{ fill: c.ink, fontSize: 12 }}
            />
            {origin > lo && (
              <ReferenceLine x={0} stroke={c.axis} strokeWidth={1.5} />
            )}
            <Tooltip
              cursor={{ fill: c.grid, fillOpacity: 0.5 }}
              content={(props) => (
                <ChartTooltip
                  active={props.active}
                  payload={props.payload}
                  title={String(props.label ?? "")}
                  format={(v) => format(v + origin)}
                />
              )}
            />
            {/* Legend in the series order (not alphabetical) and in ink: text never wears the series color. */}
            <Legend
              iconType="rect"
              wrapperStyle={{ fontSize: 13 }}
              itemSorter={(item) =>
                shown.findIndex((s) => s.label === item.value)
              }
              formatter={(value) => (
                <span style={{ color: c.ink }}>{value}</span>
              )}
            />
            {shown.map((s, i) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                fill={c.series[i]}
                barSize={12}
                // A mean right on the origin ("justo", the best answer) is a stub, not an empty row.
                minPointSize={(value) => (value === 0 ? 3 : 0)}
                radius={[0, 4, 4, 0]}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
