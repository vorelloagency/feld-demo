import { useRef } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { configure } from "@/content";
import { addItemToCart, calculateCartSummary } from "@/lib/domain/cart";
import { buildProformaPath, type QuoteLine } from "@/lib/domain/share";
import { describeOrder } from "./describe-order";

const copy = configure.approval;

interface ApprovalNoticeProps {
  original: QuoteLine;
  /** Quien aprueba tocó algo: lo que está a la vista ya no es lo que le pidieron. */
  isChanged: boolean;
  onRestore: () => void;
}

/** Para quien llega desde «Enviar a quien aprueba». */
export function ApprovalNotice({ original, isChanged, onRestore }: ApprovalNoticeProps) {
  const title = useRef<HTMLHeadingElement>(null);
  const { totalUsd } = calculateCartSummary(addItemToCart([], original.config, original.quantity));
  const order = describeOrder(original, totalUsd);

  return (
    <div role="status" className="rounded-control border-2 border-black p-5">
      <h2 ref={title} tabIndex={-1} className="title text-title-3">
        {isChanged ? copy.changed : copy.notice}
      </h2>
      <p className="mt-2">{isChanged ? copy.original(order) : order}</p>
      {isChanged ? (
        <Button
          variant="secondary"
          className="mt-4"
          onClick={() => {
            onRestore();
            title.current?.focus({ preventScroll: true }); // este botón desaparece
          }}
        >
          {copy.restore}
        </Button>
      ) : (
        <Link href={buildProformaPath([original])} className="link mt-1 inline-block py-2.5">
          {configure.summary.proforma}
        </Link>
      )}
    </div>
  );
}
