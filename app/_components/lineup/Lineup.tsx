import type { CSSProperties } from "react";
import Link from "next/link";
import { Render } from "@/components/media/Render";
import { TravelingShot } from "@/components/media/TravelingShot";
import { WidthMark } from "@/components/media/WidthMark";
import { ButtonLink } from "@/components/ui/Button";
import { home } from "@/content";
import { MODELS } from "@/lib/domain/catalog";
import { formatUsd } from "@/lib/domain/format";
import { MODEL_SHOT } from "@/lib/media/product-shots";
import { RENDERS } from "@/lib/media/renders.generated";
import { ModelList } from "./ModelList";
import s from "./lineup.module.css";

const frames = MODELS.map((model) => RENDERS[MODEL_SHOT[model.id]].frame.widthMm);
const widest = Math.max(...frames);
const total = frames.reduce((sum, width) => sum + width, 0);

const copy = home.lineup;

export function Lineup() {
  return (
    // `relative`: en un iPhone, el final de la escena anterior sigue un poco por detrás.
    <section aria-labelledby="modelos" className="page relative pt-[clamp(4rem,10vw,8.5rem)] pb-[clamp(4rem,9vw,8rem)]">
      <h2 id="modelos" className="title text-title-1">
        {copy.title}
      </h2>
      <p className="mt-3 text-lead">{copy.body}</p>

      <ModelList className={s.models} style={{ "--total": total, "--widest": widest } as CSSProperties}>
        {MODELS.map((model, index) => (
          <li key={model.id} className={s.model} style={{ "--frame": frames[index] } as CSSProperties}>
            <div className={s.product}>
              <TravelingShot id={MODEL_SHOT[model.id]} className="relative">
                <Render
                  id={MODEL_SHOT[model.id]}
                  alt={copy.alt(model.name)}
                  sizes={`(min-width: 64rem) ${Math.ceil((frames[index] / total) * 100)}vw, ${Math.ceil((frames[index] / widest) * 100)}vw`}
                />
              </TravelingShot>
              <WidthMark widthCm={model.widthCm} />
            </div>
            <div className={s.text}>
              <h3 className="title text-title-2">{model.name}</h3>
              <p className="mt-2">{model.bestFor}</p>
              <p className="data mt-3 text-lead font-medium">{formatUsd(model.basePriceUsd)}</p>
              <ButtonLink
                href={`/configurar?model=${model.id}`}
                aria-label={copy.configureModel(model.name)}
                className="mt-4"
              >
                {copy.configure}
              </ButtonLink>
            </div>
          </li>
        ))}
      </ModelList>

      <p className="mt-12 flex flex-wrap items-baseline gap-x-8 gap-y-2">
        <Link href="/configurar?vista=mesa#mesa" className="link py-1">
          {copy.measure}
        </Link>
        <Link href="/comparar" className="link py-1">
          {copy.compare}
        </Link>
        <span>{copy.priceNote}</span>
      </p>
    </section>
  );
}
