import type { MouseEvent, ReactNode } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { purchase } from "@/content";
import { calculateCartSummary, type CartItem, type DeliveryMode } from "@/lib/domain/cart";
import { formatOrderDispatch } from "@/lib/domain/conditions";
import { formatUsd } from "@/lib/domain/format";
import { buildProformaPath } from "@/lib/domain/share";
import type { CheckoutDetails } from "./use-checkout-form";
import s from "./cart.module.css";

const copy = purchase.done;

/** Lo que había al confirmar: el carrito ya está vacío. */
export interface Order {
  code: string;
  items: readonly CartItem[];
  deliveryMode: DeliveryMode;
  isCompany: boolean;
  details: CheckoutDetails;
}

/** Estos botones aparecen donde estaba «Confirmar»: el segundo clic de un doble clic no los usa. */
function skipDoubleClick(event: MouseEvent) {
  if (event.detail < 2) return;
  event.preventDefault();
  event.stopPropagation();
}

export function ConfirmationStep({ order, onLeave }: { order: Order; onLeave: () => void }) {
  const { code, items, deliveryMode, isCompany, details } = order;
  const dispatch = formatOrderDispatch(
    items.map(({ config }) => config),
    deliveryMode
  );
  // La entrega va en el enlace para que la proforma llegue al mismo total.
  const proformaPath = `${buildProformaPath(items)}&entrega=${deliveryMode}`;

  return (
    <div className={s.step}>
      <div className={`${s.body} pt-7 pb-8`}>
        <h2 className="title text-title-2">{copy.heading}</h2>
        <p className="mt-3">{copy.body}</p>

        <dl className="mt-6">
          <Row term={copy.code}>
            <span className="data font-medium">{code}</span>
          </Row>
          <Row term={copy.total}>
            <span className="data font-medium">{formatUsd(calculateCartSummary(items, deliveryMode).totalUsd)}</span>{" "}
            {copy.beforeTax}
          </Row>
        </dl>

        <h3 className="mt-7 mb-3 font-medium">{copy.next}</h3>
        <dl>
          <Row term={copy.email}>{copy.emailNote(details.email.trim())}</Row>
          <Row term={copy.dispatch[deliveryMode]}>{copy.dispatchNote[deliveryMode](dispatch, details.cityCountry.trim())}</Row>
          <Row term={copy.invoice}>{copy.invoiceNote((isCompany ? details.legalName : details.fullName).trim())}</Row>
        </dl>
      </div>

      <div className={`${s.bar} flex gap-3`} onClickCapture={skipDoubleClick}>
        {isCompany && (
          <ButtonLink href={proformaPath} onNavigate={onLeave} className="flex-1">
            {copy.proforma}
          </ButtonLink>
        )}
        <Button variant={isCompany ? "secondary" : "primary"} onClick={onLeave} className={isCompany ? "" : "flex-1"}>
          {copy.close}
        </Button>
      </div>
    </div>
  );
}

function Row({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6rem_minmax(0,1fr)] border-t border-line py-2.5">
      <dt className="text-soft">{term}</dt>
      <dd className="wrap-anywhere">{children}</dd>
    </div>
  );
}
