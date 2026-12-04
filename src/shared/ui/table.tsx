// Tables. On a desktop: a frame that scrolls sideways with the first column fixed. On a phone: one
// card per row, with the row title and each cell's column label.
import type { ComponentProps, ReactNode } from "react";

const join = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");

export function Table({
  caption,
  head,
  className,
  children,
}: {
  caption?: ReactNode;
  /** The `<th>` cells of the header row. */
  head: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className="sm:overflow-x-auto sm:rounded-md sm:border sm:border-outline-variant print:border-outline">
      <table className={join("max-sm:block", className)}>
        {caption && <caption className="max-sm:block sm:px-3 sm:pt-2">{caption}</caption>}
        <thead className="max-sm:sr-only">
          <tr className="sm:*:first:sticky sm:*:first:left-0 sm:*:first:border-r sm:*:first:border-outline-variant">
            {head}
          </tr>
        </thead>
        <tbody className="max-sm:block">{children}</tbody>
      </table>
    </div>
  );
}

export function Row({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <tr
      className={join(
        "max-sm:mb-3 max-sm:block max-sm:space-y-1 max-sm:rounded-md max-sm:border max-sm:border-outline-variant max-sm:bg-surface-container-lowest max-sm:p-3",
        className,
      )}
    >
      {children}
    </tr>
  );
}

/** The cell that names the row: the card title on a phone, the fixed first column on a desktop. */
export function RowTitle({
  as = "td",
  className,
  children,
}: {
  as?: "td" | "th";
  className?: string;
  children: ReactNode;
}) {
  const Tag = as;
  return (
    <Tag
      scope={as === "th" ? "row" : undefined}
      className={join(
        "max-sm:block max-sm:border-0 max-sm:px-0 max-sm:pt-0 max-sm:pb-1 max-sm:text-base max-sm:font-semibold max-sm:text-on-surface max-sm:wrap-anywhere sm:sticky sm:left-0 sm:border-r sm:border-outline-variant sm:bg-surface-container-lowest",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

/** A cell with `label` (its column) shows it on a phone; one without (actions) shows only its content. */
export function Cell({ label, className, children, ...rest }: ComponentProps<"td"> & { label?: string }) {
  if (!label) {
    return (
      <td {...rest} className={join("max-sm:block max-sm:border-0 max-sm:p-0 max-sm:wrap-anywhere", className)}>
        {children}
      </td>
    );
  }
  return (
    <td
      {...rest}
      className={join(
        "max-sm:flex max-sm:items-baseline max-sm:gap-x-1 max-sm:border-0 max-sm:px-0 max-sm:py-0.5 max-sm:wrap-anywhere",
        className,
      )}
    >
      <span className="shrink-0 basis-[40%] pr-2 text-xs font-semibold text-on-surface-variant sm:hidden">{label}</span>
      {children}
    </td>
  );
}
