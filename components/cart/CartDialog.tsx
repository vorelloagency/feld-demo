"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Dialog } from "@/components/ui/Dialog";
import { purchase } from "@/content";
import { calculateCartSummary, createDemoOrderCode } from "@/lib/domain/cart";
import { formatUsd } from "@/lib/domain/format";
import { keepPagePlace } from "@/lib/scroll/keep-page-place";
import { billing } from "./billing-store";
import { CART_DIALOG_ID, cart, useCartItems } from "./cart-store";
import { CartStep } from "./CartStep";
import { ConfirmationStep, type Order } from "./ConfirmationStep";
import { DetailsStep } from "./DetailsStep";
import { useCheckoutForm, type CheckoutDetails } from "./use-checkout-form";

/** El pedido entero en un diálogo: carrito, datos y confirmación. Se abre con `openCart()`. */
export function CartDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const items = useCartItems();
  const form = useCheckoutForm();
  const { deliveryMode, isCompany } = form;
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);

  const summary = calculateCartSummary(items, deliveryMode);
  const step = order ? "done" : isCheckingOut && items.length > 0 ? "details" : "cart";

  useEffect(() => keepPagePlace(dialog.current!), []);

  useEffect(() => {
    // Volver atrás cambia la página de abajo: el carrito no se queda encima.
    const leave = () => dialog.current?.close();
    window.addEventListener("popstate", leave);
    return () => window.removeEventListener("popstate", leave);
  }, []);

  /**
   * El foco va al título, que dice en qué paso estás. Cada paso se monta de nuevo
   * y empieza arriba; en una ventana baja el que se desplaza es el diálogo.
   */
  function changeStep(update: () => void) {
    flushSync(update);
    dialog.current?.scrollTo(0, 0);
    dialog.current?.querySelector("h1")?.focus();
  }

  function confirmOrder(details: CheckoutDetails) {
    if (isCompany) {
      const { legalName, taxId, country, contactEmail } = details;
      billing.save({ legalName, taxId, country, contactEmail });
    }
    changeStep(() => {
      setOrder({ code: createDemoOrderCode(), items, deliveryMode, isCompany, details });
      cart.clear();
    });
  }

  const close = () => dialog.current?.close();

  /** Vuelve al primer paso cuando el diálogo terminó de salir: antes, el cambio se vería. */
  async function handleClose() {
    const exits = dialog.current?.getAnimations() ?? [];
    await Promise.allSettled(exits.map(({ finished }) => finished));
    if (dialog.current?.open) return;
    setIsCheckingOut(false);
    setOrder(null);
  }

  return (
    <Dialog id={CART_DIALOG_ID} ref={dialog} variant="side" title={purchase[step].title} onClose={handleClose}>
      <p role="status" className="sr-only">
        {step === "cart" && purchase.cart.status(summary.itemCount, formatUsd(summary.totalUsd))}
      </p>

      {step === "cart" && (
        <CartStep
          items={items}
          summary={summary}
          deliveryMode={deliveryMode}
          onDeliveryChange={form.setDeliveryMode}
          onContinue={() => changeStep(() => setIsCheckingOut(true))}
          onLeave={close}
        />
      )}
      {step === "details" && (
        <DetailsStep
          form={form}
          summary={summary}
          onBack={() => changeStep(() => setIsCheckingOut(false))}
          onConfirm={confirmOrder}
        />
      )}
      {order && <ConfirmationStep order={order} onLeave={close} />}
    </Dialog>
  );
}
