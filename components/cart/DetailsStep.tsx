import { useRef } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/Button";
import { Choice } from "@/components/ui/Choice";
import { Field } from "@/components/ui/Field";
import { purchase } from "@/content";
import type { CartSummary } from "@/lib/domain/cart";
import { BillingFields } from "./BillingFields";
import { CheckoutBar } from "./CheckoutBar";
import type { CheckoutDetails, CheckoutForm } from "./use-checkout-form";
import s from "./cart.module.css";

const copy = purchase.details;

interface DetailsStepProps {
  form: CheckoutForm;
  summary: CartSummary;
  onBack: () => void;
  onConfirm: (details: CheckoutDetails) => void;
}

export function DetailsStep({ form, summary, onBack, onConfirm }: DetailsStepProps) {
  const { field, submit, announcement, deliveryMode, isCompany, setIsCompany } = form;
  const billing = useRef<HTMLFieldSetElement>(null);

  /** En un celular los campos nuevos aparecen por debajo de lo que se ve: los acerca. */
  function toggleCompany(checked: boolean) {
    flushSync(() => setIsCompany(checked));
    const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    billing.current?.scrollIntoView({ block: "nearest", behavior: isStill ? "instant" : "smooth" });
  }

  return (
    <form noValidate onSubmit={submit(onConfirm)} className={s.step}>
      <div className={`${s.body} pt-3 pb-6`}>
        <button type="button" onClick={onBack} className="link inline-flex min-h-11 cursor-pointer items-center">
          {copy.back}
        </button>
        <p className="mt-2">{copy.privacy}</p>

        <div className="mt-6 grid gap-5">
          {/* Con `required`, Firefox y Safari anuncian como error un campo que todavía no se tocó. */}
          <Field label={copy.fullName} autoComplete="name" aria-required {...field("fullName")} />
          <Field label={copy.email} type="email" autoComplete="email" aria-required {...field("email")} />
          {deliveryMode === "shipping" && (
            <Field
              label={copy.cityCountry}
              hint={copy.cityCountryHint}
              autoComplete="off"
              aria-required
              {...field("cityCountry")}
            />
          )}
          <Choice
            type="checkbox"
            title={copy.company}
            checked={isCompany}
            onChange={(event) => toggleCompany(event.target.checked)}
          >
            {copy.companyNote}
          </Choice>
        </div>

        {isCompany && (
          <fieldset ref={billing} className="mt-8">
            <legend>
              <h2 className="title text-title-3">{purchase.billing.legend}</h2>
            </legend>
            <div className="mt-4 grid gap-5">
              <BillingFields field={field} required />
            </div>
          </fieldset>
        )}

        <p role="status" className="sr-only">
          {announcement}
        </p>
      </div>

      <CheckoutBar totalUsd={summary.totalUsd} note={copy.recap[deliveryMode](summary.itemCount)}>
        <Button type="submit" className="w-full">
          {copy.confirm}
        </Button>
      </CheckoutBar>
    </form>
  );
}
