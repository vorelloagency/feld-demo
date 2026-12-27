"use client";

import { useState, type ReactNode } from "react";
import { SelectField } from "@/components/ui/Field";
import { checks } from "@/content";
import type { ModelId } from "@/lib/domain/catalog";
import { COMPUTERS, checkComputer, type ComputerId } from "@/lib/domain/computers";

const copy = checks.computer;
const GROUPS = [...new Set(COMPUTERS.map(({ group }) => group))];

/** «¿Qué computadora tenés?»: hasta dónde llega, con qué cable y según quién. */
export function ComputerCheck({ modelId }: { modelId: ModelId }) {
  const [selected, setSelected] = useState("");
  const computer = COMPUTERS.find(({ id }) => id === selected);

  return (
    <section id="computadora" aria-labelledby="computadora-titulo">
      <h2 id="computadora-titulo" className="title mb-4 text-title-3">
        {copy.title}
      </h2>

      <SelectField
        label={copy.label}
        hint={copy.hint}
        value={selected}
        onChange={(event) => setSelected(event.target.value)}
      >
        <option value="">{copy.empty}</option>
        {GROUPS.map((group) => (
          <optgroup key={group} label={group}>
            {COMPUTERS.filter((option) => option.group === group).map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </optgroup>
        ))}
      </SelectField>

      <div aria-live="polite">
        {computer && (
          <>
            <p className="mt-2 text-small text-soft">{computer.detail}</p>
            <Answer modelId={modelId} computerId={computer.id} />
          </>
        )}
      </div>
    </section>
  );
}

function Answer({ modelId, computerId }: { modelId: ModelId; computerId: ComputerId }) {
  const answer = checkComputer(modelId, computerId);
  const isConfirmed = answer.verdict === "confirmado";

  return (
    <>
      <h3 className="data title mt-6 text-title-2">{answer.headline}</h3>
      <p className="mt-2">{answer.explanation}</p>
      {isConfirmed && answer.chargeNote && <p className="mt-2">{answer.chargeNote}</p>}

      <dl className="mt-4 empty:hidden">
        {isConfirmed && answer.cable && <Row term={copy.cable}>{answer.cable}</Row>}
        {isConfirmed && answer.chargeW !== null && (
          <Row term={copy.charge}>{copy.upToWatts(answer.chargeW)}</Row>
        )}
        {isConfirmed && answer.signal && <Row term={copy.image}>{copy.signal[answer.signal]}</Row>}
        {answer.sources.length > 0 && (
          <Row term={copy.sources}>
            {/* El alto extra de cada enlace es para el dedo; el margen lo descuenta en las puntas. */}
            <ul className="-my-2.5">
              {answer.sources.map(({ label, url }) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noreferrer" className="link inline-block py-2.5">
                    {label}
                    <span className="sr-only"> {copy.newTab}</span>
                  </a>
                </li>
              ))}
            </ul>
          </Row>
        )}
      </dl>
    </>
  );
}

function Row({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[4.75rem_minmax(0,1fr)] border-t border-line py-2.5">
      <dt className="text-soft">{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}
