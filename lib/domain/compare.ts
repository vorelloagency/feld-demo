import { catalog, upgrade } from "../../content/dominio.ts";
import {
  MODELS,
  getModelById,
  getStandById,
  type ModelId,
  type MonitorModel,
} from "./catalog.ts";
import {
  getCurrentMonitorById,
  getCurrentMonitorDimensions,
  type CurrentMonitorId,
} from "./current-monitors.ts";
import { formatCm, formatNumber, formatSize, formatUsd } from "./format.ts";
import { PANEL_GEOMETRY, mmToCm } from "./product-geometry.ts";

// --- «¿Conviene cambiar el que tengo?» ---------------------------------------

export type UpgradeVerdict = "conviene" | "depende" | "no-conviene";

export interface UpgradeCheck {
  verdict: UpgradeVerdict;
  /** Una frase corta con la conclusión. */
  headline: string;
  /** Una o dos frases con el motivo, con números. */
  detail: string;
  ppi: { current: number; feld: number; changePct: number };
  /** Del chasis, sin peana. */
  widthCm: { current: number; feld: number; diff: number };
}

/** Cuánto tienen que subir los ppp para recomendar el cambio. */
const CLEAR_PPI_GAIN = 0.5;
/** Cuánto ancho se puede perder sin que cambie la respuesta. */
const WIDTH_LOSS_TOLERANCE_CM = 5;
/** Con menos diferencia que esta, los dos miden lo mismo. */
const SAME_WIDTH_CM = 1;

/** `ppiChange` es ppp nuevo / ppp actual − 1. */
export function getUpgradeVerdict(ppiChange: number, widthDiffCm: number): UpgradeVerdict {
  if (ppiChange < 0) return "no-conviene";
  if (ppiChange >= CLEAR_PPI_GAIN && widthDiffCm >= -WIDTH_LOSS_TOLERANCE_CM) return "conviene";
  return "depende";
}

export function checkUpgrade(modelId: ModelId, currentId: CurrentMonitorId): UpgradeCheck {
  const model = getModelById(modelId);
  const panel = PANEL_GEOMETRY[modelId];
  const current = getCurrentMonitorById(currentId);
  const currentSize = getCurrentMonitorDimensions(currentId);

  const ppiChange = model.ppi / currentSize.ppi - 1;
  const currentWidthCm = mmToCm(currentSize.widthMm);
  // Resta los valores que se muestran, para que la cuenta le cierre a quien la haga.
  const widthDiffCm = Math.round((model.widthCm - currentWidthCm) * 10) / 10;
  const pixelRatio =
    (panel.horizontalPx * panel.verticalPx) / (current.horizontalPx * current.verticalPx);

  const verdict = getUpgradeVerdict(ppiChange, widthDiffCm);
  const ppi = { current: currentSize.ppi, feld: model.ppi, changePct: Math.round(ppiChange * 100) };
  const { headline, detail } = pickAnswer(verdict, widthDiffCm, pixelRatio)({
    from: ppi.current,
    to: ppi.feld,
    changePct: ppi.changePct,
    width: formatCm(Math.abs(widthDiffCm)),
  });
  return {
    verdict,
    headline,
    detail,
    ppi,
    widthCm: { current: currentWidthCm, feld: model.widthCm, diff: widthDiffCm },
  };
}

function pickAnswer(verdict: UpgradeVerdict, widthDiffCm: number, pixelRatio: number) {
  const isSameWidth = Math.abs(widthDiffCm) < SAME_WIDTH_CM;

  if (verdict === "no-conviene") return upgrade.lessSharp;
  if (verdict === "conviene") {
    return isSameWidth && pixelRatio === 4 ? upgrade.fourTimes : upgrade.sharper;
  }
  if (widthDiffCm < -WIDTH_LOSS_TOLERANCE_CM) return upgrade.narrower;
  return isSameWidth ? upgrade.sameWidth : upgrade.wider;
}

// --- Tabla de especificaciones -----------------------------------------------

export interface SpecRow {
  id: string;
  label: string;
  /** Un dato por renglón. */
  values: Readonly<Record<ModelId, readonly string[]>>;
  differs: boolean;
}

export interface SpecGroup {
  id: string;
  label: string;
  rows: readonly SpecRow[];
}

const { specTable } = catalog;

function group(id: keyof typeof specTable.groups, rows: readonly SpecRow[]): SpecGroup {
  return { id, label: specTable.groups[id], rows };
}

function row(
  id: keyof typeof specTable.rows,
  getValue: (model: MonitorModel) => string | readonly string[]
): SpecRow {
  const values = Object.fromEntries(
    MODELS.map((model) => [model.id, [getValue(model)].flat()])
  ) as Record<ModelId, string[]>;
  const distinct = new Set(Object.values(values).map((lines) => lines.join("\n")));
  return { id, label: specTable.rows[id], values, differs: distinct.size > 1 };
}

const withUnit = (value: number, unit: string) => `${formatNumber(value)}\u00a0${unit}`;

/** Tabla de `/comparar`, armada desde el catálogo. */
export function getSpecTable(): readonly SpecGroup[] {
  return [
    group("screen", [
      row("size", (m) => `${formatNumber(m.activeDiagonalInches)}″`),
      row("resolution", (m) => m.resolution),
      row("ppi", (m) => formatNumber(m.ppi)),
      row("refresh", (m) => withUnit(m.refreshHz, "Hz")),
      row("panel", (m) => m.panelType),
      row("zones", (m) => m.backlightZones),
    ]),
    group("light-and-color", [
      row("sustained-brightness", (m) => withUnit(m.brightnessSustainedNits, "nits")),
      row("peak-brightness", (m) => withUnit(m.brightnessPeakNits, "nits")),
      row("contrast", (m) => m.contrastRatio),
      row("gamut", (m) => m.colorGamut),
      row("delta-e", (m) => `ΔE\u00a0${m.deltaE}`),
      row("bit-depth", (m) => m.bitDepth),
    ]),
    group("connection", [
      row("ports", (m) => m.ports),
      row("charging", (m) => withUnit(m.powerDeliveryW, "W")),
    ]),
    group("body", [
      row("dimensions", (m) => formatSize(m.widthCm, m.heightCm, m.depthCm)),
      row("weight", (m) => withUnit(m.weightKg, "kg")),
      row("stands", (m) => m.compatibleStands.map((id) => getStandById(id).shortLabel)),
      row("portrait", (m) => (m.supportsPivot ? specTable.portrait.yes : specTable.portrait.no)),
      row("hood", (m) =>
        m.compatibleAccessories.includes("color-hood") ? specTable.hood.yes : specTable.hood.no
      ),
    ]),
    group("price", [row("base-price", (m) => formatUsd(m.basePriceUsd))]),
  ];
}
