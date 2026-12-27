import { compare } from "@/content";
import { MODELS } from "@/lib/domain/catalog";
import type { Today } from "./current-choice";
import { LetterSample } from "./LetterSample";
import s from "./letter-strip.module.css";

const LETTER_MM = 4;

const copy = compare.letter;

/** Cuántos píxeles tiene una pantalla en el alto de la letra. */
const letterRows = (ppi: number) => Math.round((LETTER_MM / 25.4) * ppi);

export function LetterStrip({ today }: { today: Today | null }) {
  const screens = [
    ...(today ? [{ id: "hoy", name: compare.today.name(today.label), ppi: today.ppi }] : []),
    ...MODELS,
  ];

  return (
    <section aria-labelledby="letra" className="mt-[clamp(4.5rem,9vw,8rem)]">
      <h2 id="letra" className="title text-title-2">
        {copy.title}
      </h2>
      <p className="mt-3 max-w-[40rem] text-lead">{copy.body}</p>
      <div className={s.strip}>
        <ul className={s.samples}>
          {screens.map(({ id, name, ppi }) => (
            <li key={id} className={s.sample}>
              <LetterSample rows={letterRows(ppi)} label={copy.alt(name, letterRows(ppi))} />
              <div className={s.label}>
                <p className="font-medium">{name}</p>
                <p className="data">{compare.scale.density(ppi)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-5 max-w-[44rem]">{copy.note}</p>
    </section>
  );
}
