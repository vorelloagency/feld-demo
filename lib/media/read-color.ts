export type Rgb = readonly [red: number, green: number, blue: number];

/** Diferencia por canal que puede venir del navegador y no de la imagen. */
const NOISE = 3;

export const toHex = (color: Rgb) =>
  `#${color.map((channel) => channel.toString(16).padStart(2, "0")).join("").toUpperCase()}`;

/** De `rgb(119, 119, 119)`, como lo devuelve `getComputedStyle`, a sus tres canales. */
export function parseRgb(css: string): Rgb {
  const [red = 0, green = 0, blue = 0] = (css.match(/[\d.]+/g) ?? []).map((n) => Math.round(Number(n)));
  return [red, green, blue];
}

/**
 * El color de un punto. Para proteger la privacidad, algunos navegadores alteran apenas
 * lo que se lee de un `canvas` (Safari en una pestaña privada, por ejemplo). Si `read`
 * difiere tan poco del color que pinta el CSS en ese lugar, el bueno es el del CSS.
 */
export function settleColor(read: Rgb, painted?: Rgb): Rgb {
  const isNoise = painted?.every((channel, index) => Math.abs(channel - read[index]) <= NOISE);
  return painted && isNoise ? painted : read;
}
