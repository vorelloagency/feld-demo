import { LOCALE } from "../../content/dominio.ts";

/**
 * Números como se escriben en el idioma del sitio, con un espacio duro antes de
 * la unidad, para que no se separen en dos renglones.
 */

/** `decimals` es un máximo: no agrega ceros de relleno. Sin él, salen los que traiga el número. */
export function formatNumber(value: number, decimals?: number): string {
  return new Intl.NumberFormat(LOCALE, {
    // Sin esto, el español no separa los miles en los números de cuatro cifras.
    useGrouping: "always",
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatUsd(amount: number): string {
  return `USD\u00a0${formatNumber(amount, 0)}`;
}

/** Importe de un renglón de totales, con el signo menos delante de la moneda: «−USD 732». */
export function formatAmount(amountUsd: number): string {
  return amountUsd < 0 ? `−${formatUsd(-amountUsd)}` : formatUsd(amountUsd);
}

export function formatCm(cm: number): string {
  return `${formatNumber(cm, 1)}\u00a0cm`;
}

/** Ancho × alto, y profundidad si hace falta. Solo puede cortar de renglón después de un ×. */
export function formatSize(widthCm: number, heightCm: number, depthCm?: number): string {
  const sides = depthCm === undefined ? [widthCm, heightCm] : [widthCm, heightCm, depthCm];
  return `${sides.map((side) => formatNumber(side, 1)).join("\u00a0× ")}\u00a0cm`;
}
