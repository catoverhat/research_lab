import { cx } from "class-variance-authority";
import type { ReactNode } from "react";
import { labelClass } from "@/shared/ui/label";

// A name and its value; it goes inside a `<dl>`, and `wide` spans both columns of the grid.
export function Fact({
  name,
  children,
  wide,
}: {
  name: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={cx("space-y-1", wide && "md:col-span-2")}>
      <dt className={labelClass}>{name}</dt>
      <dd className="whitespace-pre-line wrap-anywhere">{children}</dd>
    </div>
  );
}
