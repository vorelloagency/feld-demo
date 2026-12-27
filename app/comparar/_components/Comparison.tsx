"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Segments } from "@/components/ui/Choice";
import { compare } from "@/content";
import { MODELS } from "@/lib/domain/catalog";
import { checkUpgrade } from "@/lib/domain/compare";
import { CURRENT_MONITORS } from "@/lib/domain/current-monitors";
import { getToday, parseCurrentChoice, type CurrentChoice, type Today } from "./current-choice";
import { LetterStrip } from "./LetterStrip";
import { ScaleRow } from "./ScaleRow";

const OPTIONS: readonly { value: CurrentChoice; label: string }[] = [
  { value: "ninguno", label: compare.today.none },
  ...CURRENT_MONITORS.map(({ id, label }) => ({ value: id, label })),
];

/**
 * Safari corta a los 100 cambios de dirección en 10 segundos, y Next hace dos por
 * elección: con una flecha apretada se llega.
 */
const URL_INTERVAL_MS = 250;

/** Todo lo que depende del monitor de hoy. */
export function Comparison() {
  // La elección vive en la URL: al volver con «atrás», Next repone la página
  // como la mandó el servidor la primera vez, pero con la última dirección.
  const saved = parseCurrentChoice(useSearchParams().get("hoy"));
  /** Lo recién elegido, hasta que la dirección lo tenga. */
  const [pending, setPending] = useState<CurrentChoice | null>(null);
  const [hasChosen, setHasChosen] = useState(false);
  const lastWrite = useRef(0);
  if (pending === saved) setPending(null);

  const choice = pending ?? saved;
  const today = getToday(choice);

  useEffect(() => {
    if (!pending) return;
    // Solo espera si hubo otro cambio recién: escribir con un enlace ya tocado cancela esa navegación.
    const wait = Math.max(0, lastWrite.current + URL_INTERVAL_MS - Date.now());
    const timer = setTimeout(() => {
      lastWrite.current = Date.now();
      window.history.replaceState(null, "", `?hoy=${pending}`);
    }, wait);
    return () => clearTimeout(timer);
  }, [pending]);

  function choose(next: CurrentChoice) {
    setHasChosen(true);
    setPending(next);
  }

  return (
    <>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-7">
        <Segments
          legend={compare.today.legend}
          name="monitor-de-hoy"
          value={choice}
          options={OPTIONS}
          onChange={choose}
        />
        <h2 className="font-[450] lg:leading-11">
          {today ? compare.scale.withToday : compare.scale.alone}
        </h2>
      </div>
      <ScaleRow today={today} />
      <p role="status" className="sr-only">
        {hasChosen && describe(today)}
      </p>
      <LetterStrip today={today} />
    </>
  );
}

/** Lo que cambió en pantalla, para quien no la ve. */
function describe(today: Today | null): string {
  if (!today) return compare.announce.alone;
  const verdicts = MODELS.map(({ id, name }) => `${name}. ${checkUpgrade(id, today.id).headline}.`);
  return [compare.announce.withToday(today.label), ...verdicts].join(" ");
}
