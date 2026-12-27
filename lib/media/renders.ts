import { APPROACH, CABLE, RENDERS, TURN, type RenderFile, type RenderId } from "./renders.generated.ts";

export type { RenderId };

type Format = "avif" | "webp";

const url = (id: string, width: number, hash: string, format: Format) =>
  `/renders/${id}-${width}.${hash}.${format}`;

/** Una toma lista para `<source>` e `<img>`. `width` y `height` son los del archivo más grande. */
export function getRender(id: RenderId) {
  const { width, height, widths, hash, avif }: RenderFile = RENDERS[id];
  const srcSet = (format: Format) => widths.map((w) => `${url(id, w, hash, format)} ${w}w`).join(", ");
  const middle = widths[Math.floor((widths.length - 1) / 2)];
  return { width, height, avif: avif && srcSet("avif"), webp: srcSet("webp"), src: url(id, middle, hash, "webp") };
}

const frame = (name: string, index: number) => `${name}-${String(index).padStart(2, "0")}`;

export const getTurnFrameUrl = (index: number, small: boolean) =>
  url(frame("giro", index), small ? TURN.smallWidth : TURN.width, TURN.hash, "webp");

/** `step` va de 1 a `APPROACH.count`: el lugar 0 es el último cuadro del giro. */
export const getApproachFrameUrl = (step: number, small: boolean) =>
  url(frame("acerca", step), small ? APPROACH.smallWidth : APPROACH.width, APPROACH.hash, "webp");

/** El archivo trae solo la zona `CABLE.box` de la toma. */
export const getCableFrameUrl = (index: number, small: boolean) =>
  url(frame("cable", index), small ? CABLE.smallWidth : CABLE.width, CABLE.hash, "webp");
