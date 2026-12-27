import type { CSSProperties } from "react";
import { Render } from "@/components/media/Render";
import { ButtonLink } from "@/components/ui/Button";
import { compare } from "@/content";
import type { MonitorModel } from "@/lib/domain/catalog";
import { checkUpgrade } from "@/lib/domain/compare";
import { formatUsd } from "@/lib/domain/format";
import { MODEL_SHOT } from "@/lib/media/product-shots";
import type { Today } from "./current-choice";
import { Figure } from "./Figure";
import { frameWidthMm, sizesFor, todayWidthMm } from "./frames";
import s from "./scale-row.module.css";

const copy = compare.model;

/** Un Feld con su veredicto. Con los cuatro en fila, cada bloque de texto arranca a la misma altura que los de al lado. */
export function ModelItem({ model, today }: { model: MonitorModel; today: Today | null }) {
  const upgrade = today && checkUpgrade(model.id, today.id);
  const shot = MODEL_SHOT[model.id];

  return (
    <li className={s.item} style={{ "--frame": frameWidthMm(shot) } as CSSProperties}>
      <Figure widthCm={model.widthCm}>
        <Render
          id={shot}
          alt={copy.alt(model.name)}
          sizes={sizesFor(shot, todayWidthMm(today))}
          // En escritorio es la imagen más grande de las que se ven al abrir.
          priority={model.id === "feld-38-wide"}
          className="w-full"
        />
      </Figure>
      <div className={s.text}>
        <div>
          <h3 className="title mt-5 text-title-3">{model.name}</h3>
          <p className="data mt-1">{compare.scale.density(model.ppi)}</p>
          <p className="mt-4">
            <span className="data text-lead font-medium">{formatUsd(model.basePriceUsd)}</span> {copy.beforeTax}
          </p>
        </div>
        <div className="mt-4">
          <h4 className="font-semibold">{upgrade ? upgrade.headline : copy.bestFor}</h4>
          <p className="mt-1">{upgrade ? upgrade.detail : model.bestFor}</p>
        </div>
        <div className="mt-5">
          <h4 className="font-semibold">{copy.notFor}</h4>
          <p className="mt-1">{model.notFor}</p>
        </div>
        <ButtonLink
          variant="secondary"
          href={`/configurar?model=${model.id}`}
          className={`mt-6 ${s.configure}`}
        >
          {copy.configure(model.name)}
        </ButtonLink>
      </div>
    </li>
  );
}
