import type { CSSProperties } from "react";
import { Render } from "@/components/media/Render";
import { compare } from "@/content";
import type { Today } from "./current-choice";
import { Figure } from "./Figure";
import { TODAY_SHOT, frameWidthMm, sizesFor } from "./frames";
import s from "./scale-row.module.css";

const LAYERS = ["hoy-24", "hoy-27", "hoy-34"] as const;

const copy = compare.today;

/** El monitor de hoy. Las tres tomas están siempre puestas: al cambiar no queda un hueco mientras baja la nueva. */
export function TodayItem({ today }: { today: Today | null }) {
  const active = today && TODAY_SHOT[today.id];

  return (
    <li
      className={`${s.item} ${s.today} ${today ? "" : s.empty}`}
      style={{ "--frame": "var(--today-mm)" } as CSSProperties}
    >
      <Figure widthCm={today?.widthCm}>
        <div className={s.stack}>
          {LAYERS.map((id) => (
            <div
              key={id}
              className={s.layer}
              data-active={id === active}
              style={{ "--frame": frameWidthMm(id) } as CSSProperties}
            >
              <Render
                id={id}
                alt={copy.alt[id]}
                // Cada una se ve solo en su propia escala.
                sizes={sizesFor(id, frameWidthMm(id))}
                priority={id === active}
                className="w-full"
              />
            </div>
          ))}
        </div>
      </Figure>
      {today && (
        <div className={s.text}>
          <h3 className="title mt-5 text-title-3">{copy.name(today.label)}</h3>
          <p className="data mt-1">{compare.scale.density(today.ppi)}</p>
          <p className="mt-4">{copy.note}</p>
        </div>
      )}
    </li>
  );
}
