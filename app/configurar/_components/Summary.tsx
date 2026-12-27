"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Stepper } from "@/components/ui/Stepper";
import { configure } from "@/content";
import {
  MAX_ITEM_QUANTITY,
  STUDIO_DISCOUNT_MIN_UNITS,
  STUDIO_DISCOUNT_RATE,
  type CartSummary,
} from "@/lib/domain/cart";
import { formatDispatch, getConditionById, getDispatchEstimate } from "@/lib/domain/conditions";
import { resolveConfiguration } from "@/lib/domain/configurator";
import { formatAmount, formatNumber, formatUsd } from "@/lib/domain/format";
import { buildApprovalPath, buildProformaPath, type QuoteLine } from "@/lib/domain/share";
import { ApprovalDialog } from "./ApprovalDialog";

const copy = configure.summary;
const DISCOUNT_PERCENT = formatNumber(STUDIO_DISCOUNT_RATE * 100, 0);
/** Lo que más pesa antes de pagar. El resto está más abajo, en las condiciones. */
const REASSURANCES = ["garantia", "pixeles", "devolucion"] as const;

interface SummaryProps {
  order: QuoteLine;
  totals: CartSummary;
  /** Con el descuento por cantidad y sin el envío, que depende del carrito entero. */
  totalUsd: number;
  onQuantityChange: (quantity: number) => void;
}

export function Summary({ order, totals, totalUsd, onQuantityChange }: SummaryProps) {
  const { config, quantity } = order;
  const { breakdown, unitPriceUsd } = resolveConfiguration(config);
  const dispatch = getDispatchEstimate(config);
  const dialog = useRef<HTMLDialogElement>(null);
  const [approvalUrl, setApprovalUrl] = useState("");

  function askForApproval() {
    // El dominio del sitio se conoce recién en el navegador.
    setApprovalUrl(new URL(buildApprovalPath(config, quantity), window.location.origin).href);
    dialog.current?.showModal();
  }

  return (
    <section aria-labelledby="pedido">
      <h2 id="pedido" className="title mb-4 text-title-3">
        {copy.title}
      </h2>

      <dl>
        {breakdown.map(({ id, label, amountUsd }) => (
          <Row key={id} term={label}>
            {amountUsd > 0 ? formatUsd(amountUsd) : configure.options.noCost(id)}
          </Row>
        ))}
        <Row term={copy.quantity} note={copy.quantityHint(STUDIO_DISCOUNT_MIN_UNITS, DISCOUNT_PERCENT)}>
          <Stepper
            label={copy.quantity}
            value={quantity}
            max={MAX_ITEM_QUANTITY}
            fewer={copy.fewer}
            more={copy.more}
            onChange={onQuantityChange}
          />
        </Row>
        {quantity > 1 && (
          <Row term={copy.subtotal(quantity, formatUsd(unitPriceUsd))}>{formatUsd(totals.subtotalUsd)}</Row>
        )}
        {totals.hasStudioDiscount && (
          <Row term={copy.discount(DISCOUNT_PERCENT)}>{formatAmount(-totals.studioDiscountUsd)}</Row>
        )}
        <Row term={copy.shipping}>{copy.shippingNote}</Row>
        <Row term={<span className="font-medium">{copy.total}</span>}>
          <span className="font-medium">{formatUsd(totalUsd)}</span>
        </Row>
      </dl>

      <p className="mt-5 font-medium">
        {formatDispatch(dispatch)}. {dispatch.reason}
      </p>
      <ul className="mt-4 grid gap-2">
        {REASSURANCES.map((id) => {
          const { title, summary } = getConditionById(id);
          return (
            <li key={id}>
              <span className="font-medium">{title}.</span> {summary}
            </li>
          );
        })}
      </ul>
      <a href="#condiciones" className="link mt-2 inline-block py-2.5">
        {copy.conditions}
      </a>

      <h3 className="mt-6 font-medium">{copy.company}</h3>
      <p className="flex flex-wrap gap-x-8">
        <button type="button" onClick={askForApproval} className="link cursor-pointer py-2.5">
          {configure.approval.dialog}
        </button>
        <Link href={buildProformaPath([order])} className="link py-2.5">
          {copy.proforma}
        </Link>
      </p>
      <ApprovalDialog ref={dialog} order={order} totalUsd={totals.totalUsd} url={approvalUrl} />
    </section>
  );
}

function Row({ term, note, children }: { term: ReactNode; note?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 border-t border-line py-2.5">
      <dt>
        {term}
        {note && <span className="block text-small text-soft">{note}</span>}
      </dt>
      <dd className="data shrink-0">{children}</dd>
    </div>
  );
}
