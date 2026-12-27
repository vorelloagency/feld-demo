/**
 * Textos que usan las reglas de `lib/domain/`. Se traducen las frases, no los
 * nombres que van antes de los dos puntos.
 *
 * `${…}` es un dato que completa la regla. `\u00a0` es un espacio y `\u2011`, un
 * guion: ninguno de los dos corta el renglón.
 */

/** Cómo se escriben los números: punto de miles y coma decimal. */
export const LOCALE = "es-ES";
/** Cómo se escriben las fechas, y el idioma que declara el PDF. */
export const DATE_LOCALE = "es-AR";

export { catalog } from "./catalogo.ts";
export { computers } from "./computadoras.ts";
export { desk } from "./mesa.ts";
export { upgrade } from "./cambio.ts";
export { purchase } from "./compra.ts";
