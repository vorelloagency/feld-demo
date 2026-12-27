"use client";

import { useState } from "react";
import { Choice } from "@/components/ui/Choice";
import { compare } from "@/content";
import { MODELS } from "@/lib/domain/catalog";
import { getSpecTable, type SpecRow } from "@/lib/domain/compare";
import { getConditionById } from "@/lib/domain/conditions";
import { SHARED_SPECS } from "./shared-specs";
import s from "./spec-table.module.css";

const copy = compare.table;
/** Lo que comparten va primero: al pedirlo, aparece al lado de la casilla. */
const GROUPS = [SHARED_SPECS, ...getSpecTable()];

/** Los roles van escritos porque en pantallas angostas el CSS cambia `display`, y eso los borra. */
export function SpecTable() {
  const [showShared, setShowShared] = useState(false);
  const groups = GROUPS.map((group) => ({
    ...group,
    rows: group.rows.filter((row) => row.differs || showShared),
  })).filter((group) => group.rows.length > 0);

  return (
    <section aria-labelledby="numeros">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <h2 id="numeros" className="title text-title-2">
          {copy.title}
        </h2>
        <Choice
          type="checkbox"
          title={copy.showShared}
          checked={showShared}
          onChange={(event) => setShowShared(event.target.checked)}
          className="max-sm:w-full"
        />
      </div>

      <table role="table" className={`mt-6 ${s.table}`}>
        <caption className="sr-only">{copy.caption}</caption>
        <thead role="rowgroup" className={s.head}>
          <tr role="row">
            <td role="cell" className={s.groupColumn} />
            <td role="cell" className={s.labelColumn} />
            {MODELS.map(({ id, name }) => (
              <th key={id} role="columnheader" scope="col" className="title text-title-3">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        {groups.map(({ id, label, rows }) => (
          <tbody key={id} role="rowgroup" className={s.body}>
            {rows.map((row, index) => (
              <tr key={row.id} role="row">
                {index === 0 && (
                  <th role="rowheader" scope="rowgroup" rowSpan={rows.length} className={`title text-title-3 ${s.group}`}>
                    {label}
                  </th>
                )}
                <th role="rowheader" scope="row" className={s.label}>
                  {row.label}
                </th>
                <Values row={row} />
              </tr>
            ))}
          </tbody>
        ))}
      </table>

      <p className="mt-5 text-small text-soft">{getConditionById("impuestos").summary}</p>
    </section>
  );
}

function Values({ row }: { row: SpecRow }) {
  if (!row.differs) {
    return (
      <td role="cell" colSpan={MODELS.length} className={`data ${s.value}`}>
        <Lines lines={row.values[MODELS[0].id]} />
      </td>
    );
  }
  return MODELS.map(({ id }) => (
    <td key={id} role="cell" className={`data ${s.value}`}>
      <Lines lines={row.values[id]} />
    </td>
  ));
}

function Lines({ lines }: { lines: readonly string[] }) {
  return lines.map((line) => (
    <span key={line} className="block">
      {keepTogether(line)}
    </span>
  ));
}

/** En una columna angosta no se parten ni un paréntesis ni una palabra con guion, como «Mini-LED». */
function keepTogether(text: string): string {
  return text
    .replace(/\(.*?\)/g, (group) => group.replaceAll(" ", "\u00a0"))
    .replaceAll("-", "-\u2060");
}
