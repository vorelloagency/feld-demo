import { desk as copy } from "../../content/dominio.ts";
import { getIncompatibilityReason, getModelById, type ModelId } from "./catalog.ts";
import { formatCm } from "./format.ts";
import { LAPTOP, STAND, getProductDimensions, mmToCm } from "./product-geometry.ts";

/**
 * «¿Entra en tu mesa?»
 *
 * La vista se compone con las tomas de frente, que están todas a la misma
 * escala. Por eso las posiciones salen en milímetros del plano del vidrio: `x`
 * desde el centro de la mesa, `z` desde la superficie hacia arriba.
 */

export const DESK_WIDTHS_CM = [120, 140, 160, 180] as const;
export type DeskWidthCm = (typeof DESK_WIDTHS_CM)[number];
export const DESK_DEPTH_CM = 75;

export type FitLevel = "holgado" | "justo" | "excede";
/** Peana o brazo VESA. */
export type Mount = "stand" | "arm";

export interface DeskInput {
  modelId: ModelId;
  deskWidthCm: DeskWidthCm;
  withLaptop: boolean;
  vertical: boolean;
  mount: Mount;
}

export interface PlacedObject {
  centerXMm: number;
  widthMm: number;
  heightMm: number;
}

export interface DeskScene {
  /** Encuadre que contiene todo con aire, centrado en `x = 0`: ancho, alto y z del borde inferior. */
  frame: { widthMm: number; heightMm: number; bottomMm: number };
  /**
   * Tapa de la mesa en perspectiva, vista desde la cámara de los renders.
   * Cuatro puntos: atrás izq., atrás der., adelante der., adelante izq.
   */
  deskTop: readonly { xMm: number; zMm: number }[];
  /** Alto del canto de adelante, ya en perspectiva: va debajo de los dos últimos puntos. */
  deskThicknessMm: number;
  monitor: PlacedObject;
  laptop: PlacedObject | null;
  fit: FitLevel;
  /** Centímetros libres a cada lado, o los que faltan. */
  freeSideCm: number;
  overflowCm: number;
  usedWidthCm: number;
  /** Del vidrio al borde de adelante, con la base contra la pared. Con brazo es una aproximación. */
  screenToEdgeCm: number;
  viewingDistanceCm: { min: number; max: number };
  headline: string;
  detail: string;
  /** Aviso si se pidió vertical en un modelo que no gira. */
  notice: string | null;
}

/**
 * Cámara de las tomas de frente (`shot_frente` en `3d/render.py`). La mesa tiene
 * que fugar igual que la base del monitor. La altura es la de la cámara, no el
 * centro del encuadre.
 */
const CAMERA = { distanceMm: 4200, heightMm: 314 } as const;
/** Hasta dónde llegan esas tomas. Es fijo para que la vista no salte al cambiar de modelo. */
const SHOT_TOP_MM = { horizontal: 555, vertical: 775 } as const;
/** La misma mesa de la habitación del modelo 3D. */
const DESK_THICKNESS_MM = 28;
const LAPTOP_GAP_MM = 60;
/** Abierta, la tapa queda casi parada: el alto que se ve es parecido a su profundidad. */
const LAPTOP_OPEN_HEIGHT_MM = LAPTOP.depthMm;
const TIGHT_SIDE_MM = 100;
const AIR_MM = 60;

const VIEWING_DISTANCE_CM: Readonly<Record<ModelId, { min: number; max: number }>> = {
  "feld-27": { min: 55, max: 80 },
  "feld-32-ref": { min: 65, max: 95 },
  "feld-38-wide": { min: 70, max: 100 },
};

export function getFitLevel(usedWidthMm: number, deskWidthMm: number): FitLevel {
  const freeSideMm = (deskWidthMm - usedWidthMm) / 2;
  if (freeSideMm < 0) return "excede";
  return freeSideMm < TIGHT_SIDE_MM ? "justo" : "holgado";
}

/** Un canto de la mesa a `yMm` del vidrio, positivo hacia el fondo, como lo ve la cámara. */
function projectDeskEdge(deskWidthMm: number, yMm: number) {
  const scale = CAMERA.distanceMm / (CAMERA.distanceMm + yMm);
  return {
    scale,
    halfWidthMm: (deskWidthMm / 2) * scale,
    zMm: CAMERA.heightMm * (1 - scale),
  };
}

export function computeDeskScene({
  modelId,
  deskWidthCm,
  withLaptop,
  vertical,
  mount,
}: DeskInput): DeskScene {
  const model = getModelById(modelId);
  const product = getProductDimensions(modelId);
  const isVertical = vertical && model.supportsPivot;
  const widthMm = isVertical ? product.heightMm : product.widthMm;
  const heightMm = isVertical ? product.widthMm : product.heightMm;

  const deskWidthMm = deskWidthCm * 10;
  const usedWidthMm = widthMm + (withLaptop ? LAPTOP_GAP_MM + LAPTOP.widthMm : 0);
  const fit = getFitLevel(usedWidthMm, deskWidthMm);
  const freeSideCm = mmToCm(Math.max(0, deskWidthMm - usedWidthMm) / 2);
  const overflowCm = mmToCm(Math.max(0, usedWidthMm - deskWidthMm));

  const glassToBackMm =
    product.depthMm + STAND.column.behindChassisMm + STAND.column.toBaseRearEdgeMm;
  const glassToFrontMm = DESK_DEPTH_CM * 10 - glassToBackMm;
  const screenToEdgeCm = mmToCm(glassToFrontMm);
  const viewingDistanceCm = VIEWING_DISTANCE_CM[modelId];

  const back = projectDeskEdge(deskWidthMm, glassToBackMm);
  const front = projectDeskEdge(deskWidthMm, -glassToFrontMm);
  const deskThicknessMm = DESK_THICKNESS_MM * front.scale;
  const bottomMm = front.zMm - deskThicknessMm - AIR_MM;
  const topMm = isVertical ? SHOT_TOP_MM.vertical : SHOT_TOP_MM.horizontal;

  return {
    frame: {
      widthMm: 2 * (Math.max(front.halfWidthMm, usedWidthMm / 2) + AIR_MM),
      heightMm: topMm - bottomMm,
      bottomMm,
    },
    deskTop: [
      { xMm: -back.halfWidthMm, zMm: back.zMm },
      { xMm: back.halfWidthMm, zMm: back.zMm },
      { xMm: front.halfWidthMm, zMm: front.zMm },
      { xMm: -front.halfWidthMm, zMm: front.zMm },
    ],
    deskThicknessMm,
    monitor: { centerXMm: (widthMm - usedWidthMm) / 2, widthMm, heightMm },
    laptop: withLaptop
      ? {
          centerXMm: (usedWidthMm - LAPTOP.widthMm) / 2,
          widthMm: LAPTOP.widthMm,
          heightMm: LAPTOP_OPEN_HEIGHT_MM,
        }
      : null,
    fit,
    freeSideCm,
    overflowCm,
    usedWidthCm: mmToCm(usedWidthMm),
    screenToEdgeCm,
    viewingDistanceCm,
    headline: copy.fit[fit](formatCm(fit === "excede" ? overflowCm : freeSideCm)),
    // El monitor solo entra en todas las mesas: si algo sobra, es la notebook.
    detail:
      (fit === "excede" ? `${copy.fitsWithoutLaptop} ` : "") +
      describeDistance(screenToEdgeCm, viewingDistanceCm, mount),
    notice: vertical && !model.supportsPivot ? describeNoPivot(modelId, mount) : null,
  };
}

function describeNoPivot(modelId: ModelId, mount: Mount): string | null {
  if (mount === "stand") return getIncompatibilityReason(modelId, "stand", "pro-pivot");
  const { name, widthCm } = getModelById(modelId);
  return copy.noPortraitOnArm(name, formatCm(widthCm));
}

function describeDistance(
  screenToEdgeCm: number,
  { min, max }: DeskScene["viewingDistanceCm"],
  mount: Mount
): string {
  // Con brazo es una aproximación: se dice sin decimales.
  const toEdgeCm = mount === "arm" ? Math.round(screenToEdgeCm) : screenToEdgeCm;
  const screen = copy.screen[mount](formatCm(DESK_DEPTH_CM), formatCm(toEdgeCm));
  const missingCm = Math.ceil(min - screenToEdgeCm);
  const viewing =
    missingCm > 0
      ? copy.viewing.farther(min, formatCm(max), formatCm(missingCm))
      : copy.viewing.atEdge(min, formatCm(max));
  return `${screen} ${viewing}`;
}
