import type { CSSProperties } from "react";
import { MODELS } from "@/lib/domain/catalog";
import type { Today } from "./current-choice";
import { EDGE_MM, MODELS_MM, WIDEST_MM, todayWidthMm } from "./frames";
import { ModelItem } from "./ModelItem";
import { TodayItem } from "./TodayItem";
import s from "./scale-row.module.css";

/** Los monitores a la misma escala. El CSS reparte el ancho a partir de estos milímetros. */
export function ScaleRow({ today }: { today: Today | null }) {
  const measures = {
    "--edge-mm": EDGE_MM,
    "--widest-mm": WIDEST_MM,
    "--models-mm": MODELS_MM,
    "--today-mm": todayWidthMm(today),
  } as CSSProperties;

  return (
    <div className={s.scale}>
      <ul className={s.row} style={measures}>
        <TodayItem today={today} />
        {MODELS.map((model) => (
          <ModelItem key={model.id} model={model} today={today} />
        ))}
      </ul>
    </div>
  );
}
