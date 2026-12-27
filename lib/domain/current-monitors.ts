import { upgrade } from "../../content/dominio.ts";

/**
 * El monitor que la persona tiene hoy, para comparar tamaño y nitidez.
 *
 * Son formatos genéricos, sin marca: las medidas del chasis suponen un marco
 * plástico corriente y solo sirven para dibujarlo a escala.
 */

export type CurrentMonitorId = "24-1080p" | "27-1440p" | "27-4k" | "34-uwqhd";

export interface CurrentMonitor {
  id: CurrentMonitorId;
  label: string;
  /** Diagonal real del panel, no la redondeada de la caja. */
  diagonalInches: number;
  horizontalPx: number;
  verticalPx: number;
}

const labels = upgrade.currentMonitors;

export const CURRENT_MONITORS: readonly CurrentMonitor[] = [
  { id: "24-1080p", label: labels["24-1080p"], diagonalInches: 23.8, horizontalPx: 1920, verticalPx: 1080 },
  { id: "27-1440p", label: labels["27-1440p"], diagonalInches: 27, horizontalPx: 2560, verticalPx: 1440 },
  { id: "27-4k", label: labels["27-4k"], diagonalInches: 27, horizontalPx: 3840, verticalPx: 2160 },
  { id: "34-uwqhd", label: labels["34-uwqhd"], diagonalInches: 34, horizontalPx: 3440, verticalPx: 1440 },
];

/** Marco plástico: laterales y techo, y el borde inferior más ancho. */
const FRAME_MM = 9;
const CHIN_MM = 22;

export interface CurrentMonitorDimensions {
  activeWidthMm: number;
  activeHeightMm: number;
  widthMm: number;
  heightMm: number;
  chinMm: number;
  ppi: number;
}

export function getCurrentMonitorById(id: CurrentMonitorId): CurrentMonitor {
  const monitor = CURRENT_MONITORS.find((item) => item.id === id);
  if (!monitor) throw new Error(`Monitor desconocido: ${id}`);
  return monitor;
}

export function getCurrentMonitorDimensions(id: CurrentMonitorId): CurrentMonitorDimensions {
  const { diagonalInches, horizontalPx, verticalPx } = getCurrentMonitorById(id);
  const ppi = Math.hypot(horizontalPx, verticalPx) / diagonalInches;
  const activeWidthMm = (horizontalPx / ppi) * 25.4;
  const activeHeightMm = (verticalPx / ppi) * 25.4;
  return {
    activeWidthMm,
    activeHeightMm,
    widthMm: activeWidthMm + FRAME_MM * 2,
    heightMm: activeHeightMm + FRAME_MM + CHIN_MM,
    chinMm: CHIN_MM,
    ppi: Math.round(ppi),
  };
}
