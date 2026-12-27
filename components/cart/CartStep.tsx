import type { ReactNode } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Choice } from "@/components/ui/Choice";
import { purchase } from "@/content";
import {
  STUDIO_DISCOUNT_MIN_UNITS,
  calculateCartSummary,
  type CartItem,
  type CartSummary,
  type DeliveryMode,
} from "@/lib/domain/cart";
import { formatOrderDispatch } from "@/lib/domain/conditions";
import { formatAmount, formatNumber, formatUsd } from "@/lib/domain/format";
import { CartLine } from "./CartLine";
import { CheckoutBar } from "./CheckoutBar";
import s from "./cart.module.css";

const { cart: copy, delivery, totals } = purchase;

interface CartStepProps {
  items: readonly CartItem[];
  summary: CartSummary;
  deliveryMode: DeliveryMode;
  onDeliveryChange: (mode: DeliveryMode) => void;
  onContinue: () => void;
  onLeave: () => void;
}

export function CartStep({ items, summary, deliveryMode, onDeliveryChange, onContinue, onLeave }: CartStepProps) {
  if (items.length === 0) {
    return (
      <div className={`${s.body} pt-6 pb-10`}>
        <p className="text-lead">{copy.empty}</p>
        <ButtonLink href="/configurar" onNavigate={onLeave} className="mt-6">
          {copy.configure}
        </ButtonLink>
      </div>
    );
  }

  const configs = items.map(({ config }) => config);

  return (
    <div className={s.step}>
      <div className={`${s.body} pb-6`}>
        <ul>
          {items.map((item) => (
            <CartLine key={item.key} item={item} onLeave={onLeave} />
          ))}
        </ul>

        <fieldset className="mt-6">
          <legend className="mb-2">
            <h2 className="font-medium">{delivery.legend}</h2>
          </legend>
          <div className="grid gap-2">
            {(["shipping", "pickup"] as const).map((mode) => (
              <Choice
                key={mode}
                name="entrega-carrito"
                value={mode}
                checked={mode === deliveryMode}
                onChange={() => onDeliveryChange(mode)}
                title={delivery[mode]}
                aside={formatUsd(calculateCartSummary(items, mode).shippingUsd)}
              >
                {delivery.note[mode](formatOrderDispatch(configs, mode))}
              </Choice>
            ))}
          </div>
        </fieldset>

        <dl className="mt-6 grid gap-2">
          <Amount label={totals.subtotal}>{formatUsd(summary.subtotalUsd)}</Amount>
          {summary.hasStudioDiscount && (
            <Amount
              label={totals.discount}
              note={totals.discountRule(formatNumber(summary.studioDiscountRate * 100, 0), STUDIO_DISCOUNT_MIN_UNITS)}
            >
              {formatAmount(-summary.studioDiscountUsd)}
            </Amount>
          )}
          <Amount
            label={totals.shipping}
            note={summary.shippingUsd > 0 && totals.untilFree(formatUsd(summary.freeShippingRemainingUsd))}
          >
            {formatUsd(summary.shippingUsd)}
          </Amount>
        </dl>
      </div>

      <CheckoutBar totalUsd={summary.totalUsd} note={totals.taxes}>
        <Button onClick={onContinue} className="w-full">
          {copy.next}
        </Button>
        <p className="mt-3">{copy.demo}</p>
      </CheckoutBar>
    </div>
  );
}

function Amount({ label, note, children }: { label: string; note?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt>
        {label}
        {note && <span className="block text-small text-soft">{note}</span>}
      </dt>
      <dd className="data">{children}</dd>
    </div>
  );
}
