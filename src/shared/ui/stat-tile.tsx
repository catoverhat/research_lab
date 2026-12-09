import { cva } from "class-variance-authority";
import type { ReactNode } from "react";
import { labelVariants } from "@/shared/ui/label";

const trendTone = cva("font-mono text-xs font-medium tabular-nums", {
  variants: {
    tone: {
      better: "text-success",
      worse: "text-error",
      neutral: "text-on-surface-variant",
    },
  },
});

export type Trend = { text: string; better: boolean | null };

type StatTileProps = Readonly<{
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  trend?: Trend;
}>;

/**
 * A headline figure. The change against the reference carries an arrow and a word,
 * never color alone; `better` says whether that change is good (null = neutral).
 */
export function StatTile({ label, value, detail, trend }: StatTileProps) {
  const tone =
    trend?.better == null ? "neutral" : trend.better ? "better" : "worse";

  return (
    <div className="space-y-1 rounded-md border border-outline-variant bg-surface-container-lowest p-4">
      <p className={labelVariants()}>{label}</p>

      {/* Smaller on a phone, where tiles sit two across: «RD$1,234.50» fits half a 390 px screen. */}
      <p className="font-mono text-xl font-medium text-on-surface tabular-nums sm:text-2xl">
        {value}
      </p>
      {detail && <p className="text-xs text-on-surface-variant">{detail}</p>}
      {trend && (
        <p className={trendTone({ tone })}>
          {trend.text}
          {trend.better != null && (
            <span className="sr-only">
              {trend.better ? " (mejor)" : " (peor)"}
            </span>
          )}
        </p>
      )}
    </div>
  );
}

/**
 * "▲ +1,0 vs referencia" with the right tone for a metric where up is good (or bad).
 * `judged` false keeps it neutral: the data is too thin or partial to call it better or worse.
 */
export function trendOf(
  diff: number | null,
  formatted: string,
  upIsGood: boolean,
  judged = true,
): Trend | undefined {
  if (diff == null) return undefined;
  if (diff === 0) return { text: "= igual que la referencia", better: null };
  const arrow = diff > 0 ? "▲" : "▼";
  return {
    text: `${arrow} ${formatted} vs referencia`,
    better: judged ? diff > 0 === upIsGood : null,
  };
}
