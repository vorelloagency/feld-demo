"use client";

import { useState, useSyncExternalStore, type SubmitEvent } from "react";
import Link from "next/link";
import { BillingFields } from "@/components/cart/BillingFields";
import { billing, useBilling } from "@/components/cart/billing-store";
import { Button } from "@/components/ui/Button";
import { Segments } from "@/components/ui/Choice";
import { proforma as copy, purchase } from "@/content";
import { validateBilling, type BillingInput } from "@/lib/domain/billing";
import type { DeliveryMode } from "@/lib/domain/cart";
import { buildProforma } from "@/lib/domain/proforma";
import { buildConfigurePath, type QuoteLine } from "@/lib/domain/share";
import { useForm } from "@/lib/ui/use-form";
import { downloadProforma } from "./download-proforma";
import { ProformaSheet } from "./ProformaSheet";
import s from "./proforma.module.css";

const DELIVERY = [
  { value: "shipping", label: purchase.delivery.shipping },
  { value: "pickup", label: purchase.delivery.pickup },
] as const;

interface ProformaViewProps {
  lines: readonly QuoteLine[];
  initialDelivery: DeliveryMode;
  issuedAt: Date;
}

const subscribeToNothing = () => () => {};

/**
 * Los datos guardados solo se pueden leer en el navegador. El HTML llega sin
 * ellos y, apenas se hidrata, el formulario arranca de nuevo ya completo. Hasta
 * entonces no responde: enviarlo sin JavaScript pondría los datos en la URL.
 */
export function ProformaView(props: ProformaViewProps) {
  const savedBilling = useBilling();
  const isHydrated = useSyncExternalStore(subscribeToNothing, () => true, () => false);

  return <ProformaEditor key={String(isHydrated)} {...props} savedBilling={savedBilling} isReady={isHydrated} />;
}

/** Acá los cuatro datos son opcionales: uno vacío no es un error; uno mal escrito, sí. */
function validateWritten(values: BillingInput) {
  const { errors } = validateBilling(values);
  for (const name of Object.keys(errors) as (keyof BillingInput)[]) {
    if (values[name].trim() === "") delete errors[name];
  }
  return errors;
}

function ProformaEditor({
  lines,
  initialDelivery,
  issuedAt,
  savedBilling,
  isReady,
}: ProformaViewProps & { savedBilling: BillingInput; isReady: boolean }) {
  const [deliveryMode, setDeliveryMode] = useState(initialDelivery);
  const [notice, setNotice] = useState("");
  const { values, field, submit, announcement } = useForm({ ...savedBilling }, validateWritten);

  const isBuyerComplete = validateBilling(values).valid;
  const proforma = buildProforma({ lines, deliveryMode, billing: values, issuedAt });

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    const { submitter } = event.nativeEvent;
    const isPrint = submitter instanceof HTMLButtonElement && submitter.value === "print";
    submit(() => {
      setNotice(isBuyerComplete ? "" : copy.withoutBuyer);
      if (isPrint) window.print();
      else downloadProforma(isBuyerComplete ? proforma : { ...proforma, buyer: [] });
    })(event);
  }

  return (
    <div className={s.page}>
      <div className={s.panel}>
        <div className={s.content}>
          <h1 className="title text-title-2">{copy.title}</h1>
          <p className="mt-3">{copy.intro}</p>

          <form
            noValidate
            inert={!isReady}
            onSubmit={handleSubmit}
            onBlur={() => billing.save(values)}
            className="mt-6"
          >
            <fieldset>
              <legend>
                <h2 className="title text-title-3">{purchase.billing.legend}</h2>
              </legend>
              <p className="mt-1 text-small text-soft">{copy.optional}</p>
              <div className={s.fields}>
                <BillingFields field={field} />
              </div>
            </fieldset>

            <Segments
              legend={purchase.delivery.legend}
              name="entrega-proforma"
              value={deliveryMode}
              options={DELIVERY}
              onChange={setDeliveryMode}
              className="mt-6 [&_label]:px-3.5" // así, a 390 px, las dos entran en un renglón
            />

            <div className="mt-6 flex flex-wrap gap-3">
              <Button type="submit">{copy.download}</Button>
              <Button type="submit" value="print" variant="secondary">
                {copy.print}
              </Button>
            </div>
            <p role="status" className="mt-3 text-small">
              {notice}
            </p>
            <p role="status" className="sr-only">
              {announcement}
            </p>
          </form>
        </div>
      </div>

      <div className={s.preview}>
        <div className={s.paper}>
          {lines.length === 1 && (
            <Link href={buildConfigurePath(lines[0].config, lines[0].quantity)} className={`link ${s.back}`}>
              {copy.back}
            </Link>
          )}
          <ProformaSheet proforma={proforma} isBuyerComplete={isBuyerComplete} />
        </div>
      </div>
    </div>
  );
}
