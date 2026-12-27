import { catalog } from "../../content/dominio.ts";
import {
  ACCESSORIES,
  GLASS_OPTIONS,
  MODELS,
  STAND_OPTIONS,
  getAccessoryById,
  getAccessoryClash,
  getGlassById,
  getModelById,
  getStandById,
  type AccessoryId,
  type GlassId,
  type ModelId,
  type StandId,
} from "./catalog.ts";
import { formatCm } from "./format.ts";

const copy = catalog.notices;

export interface MonitorConfiguration {
  modelId: ModelId;
  glassId: GlassId;
  standId: StandId;
  accessoryIds: readonly AccessoryId[];
}

export interface ConfigurationConflict {
  code:
    | "stand-pivot-unsupported"
    | "accessory-hood-unsupported"
    | "accessory-clash"
    | "invalid-url-param";
  /** Una frase: qué quedó y por qué. */
  message: string;
}

export interface PriceBreakdownItem {
  id: ModelId | GlassId | StandId | AccessoryId;
  label: string;
  /** Cero si viene incluido. */
  amountUsd: number;
}

export interface ResolvedConfiguration {
  config: MonitorConfiguration;
  unitPriceUsd: number;
  /** Todo lo elegido, también lo incluido. Suma `unitPriceUsd`. */
  breakdown: readonly PriceBreakdownItem[];
  conflicts: readonly ConfigurationConflict[];
  configKey: string;
}

/** Cuesta el precio base del modelo: no hay ningún extra elegido de antemano. */
export const DEFAULT_CONFIGURATION: MonitorConfiguration = {
  modelId: "feld-32-ref",
  glassId: "standard",
  standId: "fixed",
  accessoryIds: [],
};

const VALID_MODEL_IDS = new Set<string>(MODELS.map((m) => m.id));
const VALID_GLASS_IDS = new Set<string>(GLASS_OPTIONS.map((g) => g.id));
const VALID_STAND_IDS = new Set<string>(STAND_OPTIONS.map((s) => s.id));
const VALID_ACCESSORY_IDS = new Set<string>(ACCESSORIES.map((a) => a.id));

function normalizeAccessoryOrder(ids: readonly AccessoryId[]): AccessoryId[] {
  const selected = new Set(ids);
  return ACCESSORIES.filter((a) => selected.has(a.id)).map((a) => a.id);
}

export function buildConfigKey(config: MonitorConfiguration): string {
  const sortedAcc = normalizeAccessoryOrder(config.accessoryIds).join(",");
  return `${config.modelId}|${config.glassId}|${config.standId}|${sortedAcc}`;
}

const reportClash = (keptId: AccessoryId, removedId: AccessoryId): ConfigurationConflict => ({
  code: "accessory-clash",
  message: copy.clash(getAccessoryById(keptId).name, getAccessoryById(removedId).name),
});

export function resolveConfiguration(
  input: Partial<MonitorConfiguration>
): ResolvedConfiguration {
  const modelId: ModelId =
    input.modelId && VALID_MODEL_IDS.has(input.modelId)
      ? input.modelId
      : DEFAULT_CONFIGURATION.modelId;
  const glassId: GlassId =
    input.glassId && VALID_GLASS_IDS.has(input.glassId)
      ? input.glassId
      : DEFAULT_CONFIGURATION.glassId;
  let standId: StandId =
    input.standId && VALID_STAND_IDS.has(input.standId)
      ? input.standId
      : DEFAULT_CONFIGURATION.standId;
  const rawAccessories = (input.accessoryIds ?? []).filter((id): id is AccessoryId =>
    VALID_ACCESSORY_IDS.has(id)
  );

  const model = getModelById(modelId);
  const conflicts: ConfigurationConflict[] = [];

  if (!model.compatibleStands.includes(standId)) {
    standId = "pro-height";
    conflicts.push({
      code: "stand-pivot-unsupported",
      message: copy.portrait(model.name, formatCm(model.widthCm)),
    });
  }

  const accessoryIds: AccessoryId[] = [];
  for (const accId of normalizeAccessoryOrder(rawAccessories)) {
    // En el orden del catálogo la barra va antes que la visera: por eso es la que queda.
    const clash = getAccessoryClash(accId, accessoryIds);
    if (!model.compatibleAccessories.includes(accId)) {
      conflicts.push({
        code: "accessory-hood-unsupported",
        message: copy.hood(model.name, formatCm(model.widthCm)),
      });
    } else if (clash) {
      conflicts.push(reportClash(clash, accId));
    } else {
      accessoryIds.push(accId);
    }
  }

  const options = [getGlassById(glassId), getStandById(standId), ...accessoryIds.map(getAccessoryById)];
  const breakdown: PriceBreakdownItem[] = [
    { id: modelId, label: model.name, amountUsd: model.basePriceUsd },
    ...options.map(({ id, name, priceUsd }) => ({ id, label: name, amountUsd: priceUsd })),
  ];
  const unitPriceUsd = breakdown.reduce((sum, { amountUsd }) => sum + amountUsd, 0);

  const config: MonitorConfiguration = {
    modelId,
    glassId,
    standId,
    accessoryIds,
  };

  return {
    config,
    unitPriceUsd,
    breakdown,
    conflicts,
    configKey: buildConfigKey(config),
  };
}

/** Agrega o quita un accesorio. Si choca con otro ya elegido, queda el último que se tocó. */
export function toggleAccessory(
  config: MonitorConfiguration,
  accessoryId: AccessoryId
): Pick<ResolvedConfiguration, "config" | "conflicts"> {
  if (config.accessoryIds.includes(accessoryId)) {
    const accessoryIds = config.accessoryIds.filter((id) => id !== accessoryId);
    return { config: { ...config, accessoryIds }, conflicts: [] };
  }
  if (!getModelById(config.modelId).compatibleAccessories.includes(accessoryId)) {
    return { config, conflicts: [] };
  }
  const clash = getAccessoryClash(accessoryId, config.accessoryIds);
  const kept = config.accessoryIds.filter((id) => id !== clash);
  return {
    config: { ...config, accessoryIds: normalizeAccessoryOrder([...kept, accessoryId]) },
    conflicts: clash ? [reportClash(accessoryId, clash)] : [],
  };
}

export function configToSearchParams(config: MonitorConfiguration): URLSearchParams {
  const params = new URLSearchParams();
  params.set("model", config.modelId);
  if (config.glassId !== DEFAULT_CONFIGURATION.glassId) {
    params.set("glass", config.glassId);
  }
  if (config.standId !== DEFAULT_CONFIGURATION.standId) {
    params.set("stand", config.standId);
  }
  const orderedAcc = normalizeAccessoryOrder(config.accessoryIds);
  if (orderedAcc.length > 0) {
    params.set("acc", orderedAcc.join(","));
  }
  return params;
}

export function parseConfigFromSearchParams(
  params: URLSearchParams | Record<string, string | string[] | undefined>
): ResolvedConfiguration {
  const getParam = (key: string): string | undefined => {
    if (params instanceof URLSearchParams) {
      return params.get(key) ?? undefined;
    }
    const raw = params[key];
    return Array.isArray(raw) ? raw[0] : raw;
  };

  const urlNotices: ConfigurationConflict[] = [];

  /** La opción del enlace, si existe. Si no, avisa cuál quedó en su lugar. */
  const readOption = <Id extends string>(key: string, options: readonly { id: Id }[], unknown: string) => {
    const raw = getParam(key);
    const option = options.find(({ id }) => id === raw);
    if (raw && !option) urlNotices.push({ code: "invalid-url-param", message: unknown });
    return option?.id;
  };

  const defaultModel = getModelById(DEFAULT_CONFIGURATION.modelId).name;
  const modelId = readOption("model", MODELS, copy.unknownModel(defaultModel));
  const glassId = readOption("glass", GLASS_OPTIONS, copy.unknownGlass);
  const standId = readOption("stand", STAND_OPTIONS, copy.unknownStand);

  const accessoryTokens = (getParam("acc") ?? "")
    .split(",")
    .map((token) => token.trim())
    .filter(Boolean);
  const accessoryIds = accessoryTokens.filter((token): token is AccessoryId =>
    VALID_ACCESSORY_IDS.has(token)
  );
  if (accessoryIds.length < accessoryTokens.length) {
    urlNotices.push({
      code: "invalid-url-param",
      message: copy.unknownAccessory,
    });
  }

  const resolved = resolveConfiguration({
    modelId,
    glassId,
    standId,
    accessoryIds,
  });

  if (urlNotices.length === 0) return resolved;

  return {
    ...resolved,
    conflicts: [...urlNotices, ...resolved.conflicts],
  };
}
