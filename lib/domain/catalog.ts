import { catalog as copy } from "../../content/dominio.ts";
import { formatCm, formatUsd } from "./format.ts";
import { LIGHT_BAR, STAND, canPivot, getProductDimensions, mmToCm } from "./product-geometry.ts";

export type ModelId = "feld-27" | "feld-32-ref" | "feld-38-wide";
export type GlassId = "standard" | "nano";
export type StandId = "fixed" | "pro-height" | "pro-pivot" | "vesa";
export type AccessoryId = "tb5-cable" | "light-bar" | "color-hood";

export interface MonitorModel {
  id: ModelId;
  name: string;
  tagline: string;
  /** Para quién es. */
  bestFor: string;
  /** Para quién no es, y por qué. */
  notFor: string;
  /** La medida real. El Feld 32 tiene 31,5″. */
  activeDiagonalInches: number;
  resolution: string;
  ppi: number;
  refreshHz: number;
  panelType: string;
  backlightZones: string;
  brightnessPeakNits: number;
  brightnessSustainedNits: number;
  contrastRatio: string;
  colorGamut: readonly string[];
  deltaE: string;
  bitDepth: string;
  widthCm: number;
  heightCm: number;
  depthCm: number;
  /** Sin peana. */
  weightKg: number;
  ports: readonly string[];
  powerDeliveryW: number;
  basePriceUsd: number;
  supportsPivot: boolean;
  compatibleStands: readonly StandId[];
  compatibleAccessories: readonly AccessoryId[];
  inTheBox: readonly string[];
}

export interface GlassOption {
  id: GlassId;
  name: string;
  shortLabel: string;
  description: string;
  reflectance: string;
  priceUsd: number;
}

export interface StandOption {
  id: StandId;
  name: string;
  shortLabel: string;
  description: string;
  adjustments: readonly string[];
  priceUsd: number;
}

export interface AccessoryOption {
  id: AccessoryId;
  name: string;
  shortLabel: string;
  description: string;
  priceUsd: number;
  /** Los que ocupan el mismo lugar del monitor: no van juntos. */
  excludes?: readonly AccessoryId[];
}

/** Aparte del catálogo, para que un modelo pueda compararse con el precio de otro. */
const BASE_PRICE_USD: Readonly<Record<ModelId, number>> = {
  "feld-27": 1590,
  "feld-32-ref": 3890,
  "feld-38-wide": 2590,
};

/** Medidas de la ficha: salen de la geometría, nunca se escriben a mano. */
function sheetDimensions(id: ModelId) {
  const { widthMm, heightMm, depthMm, ppi, diagonalInches } = getProductDimensions(id);
  return {
    widthCm: mmToCm(widthMm),
    heightCm: mmToCm(heightMm),
    depthCm: mmToCm(depthMm),
    ppi,
    activeDiagonalInches: Math.round(diagonalInches * 10) / 10,
    supportsPivot: canPivot(id),
  };
}

/** Lo que se decide para cada modelo. El resto de la ficha sale de la geometría y de los textos. */
type ModelSpecs = Omit<
  MonitorModel,
  keyof ReturnType<typeof sheetDimensions> | keyof ReturnType<(typeof copy.models)[ModelId]> | "inTheBox"
>;

const SPECS: readonly ModelSpecs[] = [
  {
    id: "feld-27",
    name: "Feld 27",
    resolution: "5120\u00a0× 2880 (5K)",
    refreshHz: 60,
    brightnessPeakNits: 600,
    brightnessSustainedNits: 600,
    weightKg: 5.4,
    powerDeliveryW: 96,
    basePriceUsd: BASE_PRICE_USD["feld-27"],
    compatibleStands: ["fixed", "pro-height", "pro-pivot", "vesa"],
    compatibleAccessories: ["tb5-cable", "light-bar", "color-hood"],
  },
  {
    id: "feld-32-ref",
    name: "Feld 32 Reference",
    resolution: "6144\u00a0× 3456 (6K)",
    refreshHz: 120,
    brightnessPeakNits: 1600,
    brightnessSustainedNits: 1000,
    weightKg: 7.8,
    powerDeliveryW: 140,
    basePriceUsd: BASE_PRICE_USD["feld-32-ref"],
    compatibleStands: ["fixed", "pro-height", "pro-pivot", "vesa"],
    compatibleAccessories: ["tb5-cable", "light-bar", "color-hood"],
  },
  {
    id: "feld-38-wide",
    name: "Feld 38 Wide",
    resolution: "5120\u00a0× 2160 (5K2K, 21:9)",
    refreshHz: 120,
    brightnessPeakNits: 800,
    brightnessSustainedNits: 550,
    weightKg: 9.1,
    powerDeliveryW: 140,
    basePriceUsd: BASE_PRICE_USD["feld-38-wide"],
    compatibleStands: ["fixed", "pro-height", "vesa"],
    compatibleAccessories: ["tb5-cable", "light-bar"],
  },
];

function buildModel(specs: ModelSpecs): MonitorModel {
  const dimensions = sheetDimensions(specs.id);
  const text = copy.models[specs.id]({
    ...specs,
    ...dimensions,
    premium: formatUsd(specs.basePriceUsd - BASE_PRICE_USD["feld-27"]),
  });
  return { ...specs, ...dimensions, ...text, inTheBox: copy.inTheBox(specs.name) };
}

export const MODELS: readonly MonitorModel[] = SPECS.map(buildModel);

export const GLASS_OPTIONS: readonly GlassOption[] = [
  { id: "standard", ...copy.glass.standard, priceUsd: 0 },
  { id: "nano", ...copy.glass.nano, priceUsd: 250 },
];

const stands = copy.stands(STAND.travelMm);

export const STAND_OPTIONS: readonly StandOption[] = [
  { id: "fixed", ...stands.fixed, priceUsd: 0 },
  { id: "pro-height", ...stands["pro-height"], priceUsd: 180 },
  { id: "pro-pivot", ...stands["pro-pivot"], priceUsd: 220 },
  { id: "vesa", ...stands.vesa, priceUsd: 0 },
];

const accessories = copy.accessories(LIGHT_BAR.portNumber);

export const ACCESSORIES: readonly AccessoryOption[] = [
  { id: "tb5-cable", ...accessories["tb5-cable"], priceUsd: 95 },
  { id: "light-bar", ...accessories["light-bar"], priceUsd: 160, excludes: ["color-hood"] },
  { id: "color-hood", ...accessories["color-hood"], priceUsd: 140, excludes: ["light-bar"] },
];

export function getModelById(id: ModelId): MonitorModel {
  const model = MODELS.find((m) => m.id === id);
  if (!model) {
    throw new Error(`Modelo no encontrado: ${id}`);
  }
  return model;
}

export function getGlassById(id: GlassId): GlassOption {
  const glass = GLASS_OPTIONS.find((g) => g.id === id);
  if (!glass) {
    throw new Error(`Vidrio no encontrado: ${id}`);
  }
  return glass;
}

export function getStandById(id: StandId): StandOption {
  const stand = STAND_OPTIONS.find((s) => s.id === id);
  if (!stand) {
    throw new Error(`Soporte no encontrado: ${id}`);
  }
  return stand;
}

export function getAccessoryById(id: AccessoryId): AccessoryOption {
  const accessory = ACCESSORIES.find((a) => a.id === id);
  if (!accessory) {
    throw new Error(`Accesorio no encontrado: ${id}`);
  }
  return accessory;
}

/** El accesorio ya elegido que no puede ir junto con este, si hay alguno. */
export function getAccessoryClash(
  accessoryId: AccessoryId,
  selected: readonly AccessoryId[]
): AccessoryId | null {
  const { excludes = [] } = getAccessoryById(accessoryId);
  return selected.find((id) => excludes.includes(id)) ?? null;
}

/** Por qué una opción no va con el modelo, o `null` si va. Hoy cada tipo tiene un solo motivo posible. */
export function getIncompatibilityReason(
  modelId: ModelId,
  optionType: "stand" | "accessory",
  optionId: StandId | AccessoryId
): string | null {
  const { name, widthCm, compatibleStands, compatibleAccessories } = getModelById(modelId);
  if (optionType === "stand") {
    if (compatibleStands.includes(optionId as StandId)) return null;
    return copy.incompatible.portrait(name, formatCm(widthCm));
  }
  if (compatibleAccessories.includes(optionId as AccessoryId)) return null;
  return copy.incompatible.hood(name, formatCm(widthCm));
}
