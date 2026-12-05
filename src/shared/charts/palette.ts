// Chart colors are the design system's (docs/design/DESIGN.md, src/app/globals.css) as CSS
// variables, so charts follow light/dark like the rest of the app. Series: Okabe-Ito, validated
// on 2026-12-01 with the dataviz skill's validate_palette.js on both card surfaces (light #FFFFFF,
// dark #0B1C30): every check passes; series 3/4 sit at deutan ΔE 7.6, legal only with secondary
// encoding, which every chart has (legend in series order, 2px gaps between bars, table twin).
export const chartColors = {
  series: [
    "var(--color-series-1)",
    "var(--color-series-2)",
    "var(--color-series-3)",
    "var(--color-series-4)",
  ],
  /** The card behind the chart: rings around marks and the hollow reference dot. */
  surface: "var(--color-surface-container-lowest)",
  ink: "var(--color-on-surface)",
  inkSecondary: "var(--color-on-surface-variant)",
  grid: "var(--color-outline-variant)",
  axis: "var(--color-outline)",
};

/** Categorical series cap per chart: past it, fold or use small multiples (never a generated hue). */
export const maxSeries = chartColors.series.length;
