import type { AccessoryId, GlassId, ModelId, StandId } from "../domain/catalog.ts";
import type { MonitorConfiguration } from "../domain/configurator.ts";
import type { RenderId } from "./renders.generated.ts";

/**
 * Qué toma corresponde a cada configuración. El 38 Wide no tiene tomas con visera ni
 * con la peana que gira: el catálogo no deja elegirlas, así que acá nunca se piden.
 */

/** Las tomas de frente traen sus medidas: con eso se dibujan a escala. */
export type FrontShot = Extract<RenderId, `frente-${string}`>;

const SIZE = {
  "feld-27": "27",
  "feld-32-ref": "32",
  "feld-38-wide": "38",
} as const satisfies Record<ModelId, string>;

const STAND = {
  fixed: "fija",
  "pro-height": "altura",
  "pro-pivot": "giro",
  vesa: "vesa",
} as const satisfies Record<StandId, string>;

const GLASS = { standard: "estandar", nano: "nano" } as const satisfies Record<GlassId, string>;

/** Cada modelo de frente, con la peana de serie. */
export const MODEL_SHOT = {
  "feld-27": "frente-27-peana",
  "feld-32-ref": "frente-32-peana",
  "feld-38-wide": "frente-38-peana",
} as const satisfies Record<ModelId, FrontShot>;

/** La barra y la visera ocupan el mismo canto: nunca van juntas. */
function getTop(accessoryIds: readonly AccessoryId[]): string[] {
  if (accessoryIds.includes("light-bar")) return ["barra"];
  return accessoryIds.includes("color-hood") ? ["visera"] : [];
}

const shot = (...parts: readonly string[]) => parts.join("-") as RenderId;

/** De frente las tres peanas se ven igual. Con VESA no hay ninguna. */
export function getFrontShot({ modelId, standId, accessoryIds }: MonitorConfiguration): FrontShot {
  const support = standId === "vesa" ? "vesa" : "peana";
  return shot("frente", SIZE[modelId], support, ...getTop(accessoryIds)) as FrontShot;
}

/** De frente y en vertical. Los accesorios del canto no van: al girar quedarían a un costado. */
export function getVerticalShot({ modelId, standId }: MonitorConfiguration): FrontShot | null {
  if (modelId === "feld-38-wide") return null;
  return shot("frente", SIZE[modelId], "vertical", ...(standId === "vesa" ? ["vesa"] : [])) as FrontShot;
}

/** De atrás: el monitor con su soporte y, encima, una capa por accesorio. */
export function getBackShots({ modelId, standId, accessoryIds }: MonitorConfiguration) {
  // El cable de 1 m viene en la caja: el que se ve es el de 2 m, si se eligió.
  const cable = accessoryIds.includes("tb5-cable") ? [standId === "vesa" ? "cable-vesa" : "cable"] : [];
  return {
    base: shot("dorso", SIZE[modelId], STAND[standId]),
    layers: [...getTop(accessoryIds), ...cable].map((layer) => shot("dorso", SIZE[modelId], "capa", layer)),
  };
}

export const getGlassShot = ({ modelId, glassId }: MonitorConfiguration): RenderId =>
  shot("vidrio", SIZE[modelId], GLASS[glassId]);
