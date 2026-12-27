"use client";

import { useState } from "react";
import { EMPTY_BILLING, validateBilling } from "@/lib/domain/billing";
import { validateCheckoutForm, type DeliveryMode } from "@/lib/domain/cart";
import { useForm } from "@/lib/ui/use-form";

const EMPTY_DETAILS = { fullName: "", email: "", cityCountry: "", ...EMPTY_BILLING };

export type CheckoutDetails = typeof EMPTY_DETAILS;

/** Lo que se elige y se escribe durante el pedido. Sigue ahí al ir y volver entre pasos. */
export function useCheckoutForm() {
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>("shipping");
  const [isCompany, setIsCompany] = useState(false);
  const form = useForm(EMPTY_DETAILS, (details) => ({
    ...validateCheckoutForm({ ...details, deliveryMode }).errors,
    ...(isCompany && validateBilling(details).errors),
  }));

  return { ...form, deliveryMode, setDeliveryMode, isCompany, setIsCompany };
}

export type CheckoutForm = ReturnType<typeof useCheckoutForm>;
