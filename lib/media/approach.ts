import type { Place } from "./frame-sequence.ts";
import { APPROACH, TURN } from "./renders.generated.ts";

/**
 * La cámara va del último cuadro del giro a la toma de cerca de los puertos. Cada
 * cuadro abarca algo distinto; `APPROACH.zones` dice dónde cae en él esa toma, y con
 * eso se ponen uno sobre otro sin que la imagen salte.
 */

/** Lugar de la toma de los puertos: izquierda, arriba y ancho. */
export type Zone = readonly [left: number, top: number, width: number];

/** El último cuadro del giro. En la misma tira siguen los del acercamiento. */
export const LAST_TURN_FRAME = TURN.count - 1;

/** Dónde cae la toma de los puertos cuando el último cuadro del giro ocupa `place`. */
export function zoneInTurn([left, top, width, height]: Place): Zone {
  const [x, y, span] = APPROACH.zones[0];
  return [left + x * width, top + y * height, span * width];
}

/** Dónde va un cuadro para que la toma de los puertos caiga justo en `zone`. */
export function placeFrame(index: number, [left, top, width]: Zone): Place {
  const step = Math.max(0, index - LAST_TURN_FRAME);
  const [x, y, span] = APPROACH.zones[step];
  const file = step ? APPROACH : TURN;
  const frameWidth = width / span;
  const frameHeight = (frameWidth * file.height) / file.width;
  return [left - x * frameWidth, top - y * frameHeight, frameWidth, frameHeight];
}

/** Una cámara que avanza a velocidad constante agranda en proporción, no en línea recta. */
export function zoneBetween(from: Zone, to: Zone, progress: number): Zone {
  const width = from[2] * (to[2] / from[2]) ** progress;
  const moved = (width - from[2]) / (to[2] - from[2]);
  return [from[0] + (to[0] - from[0]) * moved, from[1] + (to[1] - from[1]) * moved, width];
}

/** Hasta dónde llega la imagen hacia abajo, entre un cuadro y el siguiente. */
export function imageBottom(view: number, zone: Zone): number {
  const [before, after] = [Math.floor(view), Math.ceil(view)].map((index) => {
    const [, top, , height] = placeFrame(index, zone);
    return top + height;
  });
  return before + (after - before) * (view % 1);
}

/** Dónde queda el borde inferior del monitor: está en el mismo plano que los puertos y crece con ellos. */
export const monitorBottom = ([, top, width]: Zone) => top + 0.9 * width;
