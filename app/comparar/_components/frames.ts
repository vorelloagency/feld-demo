import { MODELS } from "@/lib/domain/catalog";
import type { CurrentMonitorId } from "@/lib/domain/current-monitors";
import { MODEL_SHOT } from "@/lib/media/product-shots";
import { RENDERS, type RenderId } from "@/lib/media/renders.generated";
import type { Today } from "./current-choice";

/** Lo que cada toma deja libre a los costados del monitor. */
export const EDGE_MM = 40;

export const TODAY_SHOT = {
  "24-1080p": "hoy-24",
  "27-1440p": "hoy-27",
  "27-4k": "hoy-27",
  "34-uwqhd": "hoy-34",
} as const satisfies Record<CurrentMonitorId, RenderId>;

type Shot = (typeof MODEL_SHOT)[keyof typeof MODEL_SHOT] | (typeof TODAY_SHOT)[CurrentMonitorId];

export const frameWidthMm = (id: Shot): number => RENDERS[id].frame.widthMm;

/** Lo que ocupa en la fila el monitor de hoy. Sin monitor, nada. */
export const todayWidthMm = (today: Today | null): number =>
  today ? frameWidthMm(TODAY_SHOT[today.id]) : 0;

const models = MODELS.map(({ id }) => frameWidthMm(MODEL_SHOT[id]));
export const WIDEST_MM = Math.max(...models);
export const MODELS_MM = models.reduce((sum, width) => sum + width, 0);

/**
 * Lo que ocupa una toma en cada composición de `scale-row.module.css`. En fila
 * depende de `todayMm`: sin el monitor de hoy, los Feld crecen y piden un archivo más grande.
 */
export function sizesFor(id: Shot, todayMm: number): string {
  const inRow = frameWidthMm(id) / (todayMm + MODELS_MM - 2 * EDGE_MM);
  const stacked = frameWidthMm(id) / (WIDEST_MM - 2 * EDGE_MM);
  return [
    `(min-width: 90rem) ${Math.ceil(inRow * 1344)}px`,
    `(min-width: 80rem) ${Math.ceil(inRow * 94)}vw`,
    `(min-width: 40rem) ${Math.ceil(stacked * 47)}vw`,
    `${Math.ceil(stacked * 92)}vw`,
  ].join(", ");
}
