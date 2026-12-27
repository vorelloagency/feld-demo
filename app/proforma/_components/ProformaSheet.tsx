import { Fragment } from "react";
import { proforma as content } from "@/content";
import { purchase } from "@/content/dominio";
import { formatAmount, formatUsd } from "@/lib/domain/format";
import type { Proforma } from "@/lib/domain/proforma";
import s from "./sheet.module.css";

const copy = purchase.proforma.sheet;

/** La proforma en pantalla y en papel. Dice lo mismo que el PDF, en el mismo orden y con sus rótulos. */
export function ProformaSheet({ proforma, isBuyerComplete }: { proforma: Proforma; isBuyerComplete: boolean }) {
  const facts = [
    [copy.number, proforma.number],
    [copy.issuedOn, proforma.issuedOn],
    [copy.validUntil, proforma.validUntil],
    [copy.dispatch, proforma.dispatch],
  ];

  return (
    <article className={s.sheet}>
      <header className={s.columns}>
        <h2 className={s.title}>{copy.title}</h2>
        <dl className={s.facts}>
          {facts.map(([label, value]) => (
            <Fragment key={label}>
              <dt>{label}</dt>
              <dd className="data">{value}</dd>
            </Fragment>
          ))}
        </dl>
      </header>

      <div className={`${s.columns} ${s.parties}`}>
        <Party label={copy.seller} lines={proforma.seller} />
        {proforma.buyer.length > 0 && (
          <div className={isBuyerComplete ? undefined : s.pending}>
            <Party label={copy.buyer} lines={proforma.buyer} />
            {!isBuyerComplete && <p className={`${s.small} text-soft`}>{content.buyerPending}</p>}
          </div>
        )}
      </div>

      <LinesTable lines={proforma.lines} />

      <dl className={s.totals}>
        {proforma.totals.map(({ label, amountUsd }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className="data">{formatAmount(amountUsd)}</dd>
          </div>
        ))}
      </dl>

      <footer className={`${s.notes} ${s.small}`}>
        {proforma.notes.map((note) => (
          <p key={note}>{note}</p>
        ))}
      </footer>
    </article>
  );
}

function Party({ label, lines }: { label: string; lines: readonly string[] }) {
  return (
    <div>
      <h3 className="font-semibold">{label}</h3>
      {lines.map((line, index) => (
        <p key={index}>{line}</p>
      ))}
    </div>
  );
}

/**
 * En una hoja angosta los renglones se reacomodan con `display: grid`, y ahí los
 * navegadores dejan de leerla como tabla: los `role` lo sostienen.
 */
function LinesTable({ lines }: { lines: Proforma["lines"] }) {
  return (
    <table role="table" className={s.table}>
      <thead role="rowgroup" className={s.small}>
        <tr role="row">
          {[copy.description, copy.quantity, copy.unitPrice, copy.amount].map((label) => (
            <th key={label} role="columnheader" scope="col">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {lines.map(({ description, details, quantity, unitUsd, totalUsd }) => (
          <tr key={[description, ...details].join()} role="row">
            <th role="rowheader" scope="row">
              <span className="font-semibold">{description}</span>
              {details.map((detail) => (
                <span key={detail} className={`block ${s.small}`}>
                  {detail}
                </span>
              ))}
            </th>
            <td role="cell" className="data">
              {quantity}
            </td>
            <td role="cell" className="data">
              {formatUsd(unitUsd)}
            </td>
            <td role="cell" className="data">
              {formatUsd(totalUsd)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
