import type { ComponentProps } from "react";
import { Field } from "@/components/ui/Field";
import { purchase } from "@/content";
import type { BillingInput } from "@/lib/domain/billing";

const copy = purchase.billing;

interface BillingFieldsProps {
  /** El `field` de `useForm`, en un formulario que tenga estos cuatro datos. */
  field: (name: keyof BillingInput) => Omit<ComponentProps<typeof Field>, "label">;
  /** En el pedido hacen falta los cuatro; en la proforma son opcionales. */
  required?: boolean;
}

/** Los cuatro datos de la factura: los piden el pedido y la proforma. */
export function BillingFields({ field, required }: BillingFieldsProps) {
  return (
    <>
      <Field
        label={copy.legalName}
        hint={copy.legalNameHint}
        autoComplete="organization"
        aria-required={required}
        {...field("legalName")}
      />
      <Field
        label={copy.taxId}
        hint={copy.taxIdHint}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        aria-required={required}
        {...field("taxId")}
      />
      <Field
        label={copy.country}
        autoComplete="country-name"
        aria-required={required}
        {...field("country")}
      />
      <Field
        label={copy.contactEmail}
        type="email"
        autoComplete="email"
        aria-required={required}
        {...field("contactEmail")}
      />
    </>
  );
}
