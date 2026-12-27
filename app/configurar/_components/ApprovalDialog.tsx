import type { Ref } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { Dialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { buildApprovalEmail, type QuoteLine } from "@/lib/domain/share";
import { configure } from "@/content";
import { describeOrder } from "./describe-order";

const copy = configure.approval;

interface ApprovalDialogProps {
  ref: Ref<HTMLDialogElement>;
  order: QuoteLine;
  /** Con envío. */
  totalUsd: number;
  /** La dirección completa del pedido. */
  url: string;
}

/** El pedido en un enlace, para quien decide la compra. */
export function ApprovalDialog({ ref, order, totalUsd, url }: ApprovalDialogProps) {
  const { subject, body } = buildApprovalEmail({ url, ...order });
  const email = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <Dialog ref={ref} title={copy.dialog}>
      <div className="overflow-y-auto overscroll-contain p-[clamp(1.25rem,5vw,2rem)]">
        <p className="mb-6">{describeOrder(order, totalUsd)}</p>
        <Field
          label={copy.link}
          hint={copy.linkHint}
          value={url}
          readOnly
          onFocus={(event) => event.target.select()}
        />
        <div className="mt-4 grid justify-items-start gap-3">
          <CopyButton
            variant="primary"
            text={url}
            label={copy.copy}
            copied={copy.copied}
            failed={copy.copyFailed}
          />
          <ButtonLink variant="secondary" href={email} aria-describedby="correo-nota">
            {copy.email}
          </ButtonLink>
        </div>
        <p id="correo-nota" className="mt-3 text-small text-soft">
          {copy.emailHint}
        </p>
      </div>
    </Dialog>
  );
}
