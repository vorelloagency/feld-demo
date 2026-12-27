import type { ModelId } from "./catalog.ts";
import { CURRENT_MONITORS, getCurrentMonitorDimensions } from "./current-monitors.ts";

/**
 * Fuente única de medidas de Feld, en milímetros.
 *
 * La ficha técnica, el simulador de escritorio y el modelo 3D (`3d/`) salen de
 * este archivo. Las medidas del chasis no se escriben a mano: se derivan del
 * panel y del bisel, así una ficha no puede contradecir a un render.
 */

/** Frente: marco de aluminio visible más borde negro bajo el vidrio. */
export const BEZEL = { aluminiumMm: 1.2, maskMm: 6.8 } as const;
export const BEZEL_MM = BEZEL.aluminiumMm + BEZEL.maskMm;

export interface PanelGeometry {
  horizontalPx: number;
  verticalPx: number;
  pixelPitchMm: number;
  chassisDepthMm: number;
}

export const PANEL_GEOMETRY: Readonly<Record<ModelId, PanelGeometry>> = {
  "feld-27": { horizontalPx: 5120, verticalPx: 2880, pixelPitchMm: 0.11655, chassisDepthMm: 28 },
  "feld-32-ref": { horizontalPx: 6144, verticalPx: 3456, pixelPitchMm: 0.1135, chassisDepthMm: 31 },
  "feld-38-wide": { horizontalPx: 5120, verticalPx: 2160, pixelPitchMm: 0.1737, chassisDepthMm: 33 },
};

/** Zona fresada donde apoya la peana o la placa VESA. Idéntica en los tres modelos. */
export const MOUNT_FIELD = {
  sizeMm: 150,
  cornerRadiusMm: 7,
  depthMm: 4,
  vesaPatternMm: 100,
} as const;

export type PortKind = "power" | "usb-c" | "displayport" | "audio";

export interface PortGeometry {
  number: number;
  kind: PortKind;
  /** Distancia al borde de la bahía más cercano a la peana, vista desde atrás. */
  offsetMm: number;
  models: readonly ModelId[];
}

const ALL: readonly ModelId[] = ["feld-27", "feld-32-ref", "feld-38-wide"];
const PRO: readonly ModelId[] = ["feld-32-ref", "feld-38-wide"];

export const PORT_BAY = {
  widthMm: 168,
  heightMm: 30,
  cornerRadiusMm: 5,
  depthMm: 9,
  /** Centro de la bahía respecto del centro del chasis, vista desde atrás. */
  centerXMm: 183,
  centerZMm: -60,
} as const;

export const PORTS: readonly PortGeometry[] = [
  { number: 1, kind: "usb-c", offsetMm: 17, models: ALL },
  { number: 2, kind: "usb-c", offsetMm: 36, models: PRO },
  { number: 3, kind: "displayport", offsetMm: 59, models: ALL },
  { number: 4, kind: "usb-c", offsetMm: 82, models: ALL },
  { number: 5, kind: "usb-c", offsetMm: 99, models: ALL },
  { number: 6, kind: "audio", offsetMm: 115, models: PRO },
  { number: 7, kind: "power", offsetMm: 146, models: ALL },
];

/** Rejilla trasera de ventilación. */
export const VENT = {
  pitchMm: 5,
  holeDiameterMm: 2.6,
  rows: 9,
  topMarginMm: 24,
  sideMarginMm: 36,
} as const;

/** Una sola base y una sola columna para los tres modelos. */
export const STAND = {
  base: { sizeMm: 216, thicknessMm: 8, cornerRadiusMm: 10 },
  column: { diameterMm: 36, behindChassisMm: 62, toBaseRearEdgeMm: 40 },
  fixedAxisHeightMm: 314,
  minAxisHeightMm: 264,
  travelMm: 120,
} as const;

/** Barra de luz: apoya en el canto superior y se alimenta del puerto 5. */
export const LIGHT_BAR = {
  lengthMm: 460,
  sectionMm: { depth: 26, height: 14 },
  /** Separación entre el canto del monitor y la cara inferior de la barra. */
  gapMm: 9,
  portNumber: 5,
} as const;

/** Visera: tres paneles que abrazan el chasis por arriba y por los costados. */
export const COLOR_HOOD = { depthMm: 130, thicknessMm: 3, gripMm: 12 } as const;

/** Notebook de 14″ genérica, abierta a 110°. Solo sirve de referencia de tamaño. */
export const LAPTOP = { widthMm: 312, depthMm: 221, thicknessMm: 11 } as const;

export interface ProductDimensions {
  activeWidthMm: number;
  activeHeightMm: number;
  widthMm: number;
  heightMm: number;
  depthMm: number;
  ppi: number;
  diagonalInches: number;
}

export function getProductDimensions(modelId: ModelId): ProductDimensions {
  const panel = PANEL_GEOMETRY[modelId];
  const activeWidthMm = panel.horizontalPx * panel.pixelPitchMm;
  const activeHeightMm = panel.verticalPx * panel.pixelPitchMm;
  return {
    activeWidthMm,
    activeHeightMm,
    widthMm: activeWidthMm + BEZEL_MM * 2,
    heightMm: activeHeightMm + BEZEL_MM * 2,
    depthMm: panel.chassisDepthMm,
    ppi: Math.round(25.4 / panel.pixelPitchMm),
    diagonalInches: Math.hypot(activeWidthMm, activeHeightMm) / 25.4,
  };
}

/** Milímetros a centímetros con un decimal, como figura en la ficha. */
export function mmToCm(mm: number): number {
  return Math.round(mm) / 10;
}

/**
 * Ángulo que hay que inclinar el conjunto hacia adelante para que caiga.
 * El centro de masa se toma en el medio del chasis, sin contar la base, que
 * suma estabilidad: el resultado queda del lado seguro.
 */
export function getForwardTipAngleDeg(modelId: ModelId, axisHeightMm: number): number {
  const { depthMm } = getProductDimensions(modelId);
  const columnToFrontEdge = STAND.base.sizeMm - STAND.column.toBaseRearEdgeMm;
  const columnToMass = STAND.column.behindChassisMm + depthMm / 2;
  return (Math.atan2(columnToFrontEdge - columnToMass, axisHeightMm) * 180) / Math.PI;
}

/**
 * De pie, medio ancho del monitor tiene que entrar entre el eje de la peana en
 * su punto más alto y la base.
 */
export function canPivot(modelId: ModelId): boolean {
  const highestAxisMm = STAND.minAxisHeightMm + STAND.travelMm;
  return getProductDimensions(modelId).widthMm / 2 < highestAxisMm - STAND.base.thicknessMm;
}

/** Datos que consume Blender. `3d/geometry.json` es una copia generada. */
export function buildGeometryExport() {
  return {
    bezel: BEZEL,
    models: Object.fromEntries(
      (Object.keys(PANEL_GEOMETRY) as ModelId[]).map((id) => [
        id,
        { ...getProductDimensions(id), ports: PORTS.filter((port) => port.models.includes(id)) },
      ])
    ),
    mountField: MOUNT_FIELD,
    portBay: PORT_BAY,
    vent: VENT,
    stand: STAND,
    lightBar: LIGHT_BAR,
    hood: COLOR_HOOD,
    laptop: LAPTOP,
    currentMonitors: Object.fromEntries(
      CURRENT_MONITORS.map((monitor) => [monitor.id, getCurrentMonitorDimensions(monitor.id)])
    ),
  };
}
