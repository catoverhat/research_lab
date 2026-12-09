export const dash = "—";

export const money = (
  value: number | null | undefined,
  currency = "DOP",
  digits = 2,
) =>
  value == null
    ? dash
    : new Intl.NumberFormat("es-DO", {
        style: "currency",
        currency,
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      }).format(value);

export const num = (value: number | null | undefined, digits = 2) =>
  value == null
    ? dash
    : new Intl.NumberFormat("es-DO", { maximumFractionDigits: digits }).format(
        value,
      );

export const text = (value: string | null | undefined) => value || dash;

/** A 40-hex commit shows as its first 7 characters; a version or anything else as it came. */
export const shortRevision = (value: string | null) =>
  value && /^[0-9a-f]{40}$/i.test(value) ? value.slice(0, 7) : value;

/** A difference with its sign: "+1,5" / "−0,5" / "0" (true minus sign, readable at a glance). */
export const signed = (value: number | null | undefined, digits = 1) => {
  if (value == null) return dash;
  const abs = num(Math.abs(value), digits);
  return value > 0 ? `+${abs}` : value < 0 ? `−${abs}` : abs;
};

/** "+25%" / "−10%" (the same true minus sign as `signed`). */
export const percent = (ratio: number | null | undefined) =>
  ratio == null
    ? dash
    : new Intl.NumberFormat("es-DO", {
        style: "percent",
        maximumFractionDigits: 0,
        signDisplay: "exceptZero",
      })
        .format(ratio)
        .replace("-", "−");

// A stored date ("2026-11-27") is a calendar day, so it is read and shown in UTC to keep the same day.
const dayFormat = new Intl.DateTimeFormat("es-DO", {
  timeZone: "UTC",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** "2026-11-27" -> "27/11/2026"; null -> the fallback ("—" unless given); anything else as it came. */
export const date = (value: string | null | undefined, fallback = dash) => {
  if (!value) return fallback;
  const day = new Date(value);
  return Number.isNaN(day.getTime()) ? value : dayFormat.format(day);
};

// A moment (a timestamp such as created_at) happened somewhere: its day is the one in the Dominican Republic.
const localDayFormat = new Intl.DateTimeFormat("es-DO", {
  timeZone: "America/Santo_Domingo",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** "2026-12-07T02:30:00Z" -> "06/12/2026" (still the 6th in Santo Domingo); null -> "—". */
export const localDate = (value: string | null | undefined) =>
  value ? localDayFormat.format(new Date(value)) : dash;

const clockFormat = new Intl.DateTimeFormat("es-DO", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** A moment's hour on the clock of whoever looks at it: "14:32". */
export const clock = (value: Date) => clockFormat.format(value);

/** A file's weight: "342 KB", or "1.2 MB" from a megabyte up (1 KB at least). */
export const fileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${num(Math.max(1, Math.round(bytes / 1024)), 0)} KB`
    : `${num(bytes / (1024 * 1024), 1)} MB`;

/** Label for a stored code ("draft" -> "Borrador"); unknown codes show as they are. */
export const label = (labels: Record<string, string>, value: string | null) =>
  value == null ? dash : (labels[value] ?? value);

// Prices and experiments are recorded in the Dominican Republic: "today" is the local day there.
export const today = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "America/Santo_Domingo" });

/** The stored unit as shown: g, ml or "ud." (the database says "unit"). */
export const unitLabel = (unit: string | null | undefined) =>
  unit === "unit" ? "ud." : (unit ?? dash);

/** "Munné Chocolate 453.6 g", with a no-break space so the size never wraps apart from its unit. */
export const productLabel = (p: {
  brand: string | null;
  name: string;
  package_size: number;
  unit: string;
}) =>
  [p.brand, p.name, `${num(p.package_size, 1)}\u00a0${unitLabel(p.unit)}`]
    .filter(Boolean)
    .join(" ");

const labelOrder = new Intl.Collator("es", { numeric: true });

/** Spanish, numeric-aware order for product labels ("2 g" before "10 g"): the one every listing uses. */
export const compareLabels = labelOrder.compare;

/**
 * Sort order for rows that carry a product embed: by the label as shown ("2 g" before "10 g"),
 * products missing last. Ingredients of one recipe share created_at, so nothing else orders them.
 */
export const byProduct = (
  a: { products: Parameters<typeof productLabel>[0] | null },
  b: { products: Parameters<typeof productLabel>[0] | null },
) =>
  a.products && b.products
    ? compareLabels(productLabel(a.products), productLabel(b.products))
    : Number(!a.products) - Number(!b.products);

/** "falta 1 precio" / "faltan 3 precios" */
export const missing = (n: number, noun: string) =>
  n === 1 ? `falta 1 ${noun}` : `faltan ${n} ${noun}s`;
