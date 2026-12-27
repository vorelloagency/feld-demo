import type { ReactNode } from "react";
import { purchase } from "@/content";
import { formatUsd } from "@/lib/domain/format";
import s from "./cart.module.css";

interface CheckoutBarProps {
  totalUsd: number;
  /** Qué incluye el total, o qué falta sumarle. */
  note: string;
  children: ReactNode;
}

/** El pie fijo del diálogo: el total y, debajo, la única decisión del paso. */
export function CheckoutBar({ totalUsd, note, children }: CheckoutBarProps) {
  return (
    <div className={s.bar}>
      <dl className="flex items-baseline justify-between gap-4">
        <dt className="font-medium">{purchase.totals.total}</dt>
        <dd className="data text-title-3 font-medium">{formatUsd(totalUsd)}</dd>
      </dl>
      <p className="mb-3.5 text-small text-soft">{note}</p>
      {children}
    </div>
  );
}
