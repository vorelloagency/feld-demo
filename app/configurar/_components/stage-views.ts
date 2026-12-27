import { configure } from "@/content";
import { getAccessoryById, getModelById, getStandById } from "@/lib/domain/catalog";
import type { MonitorConfiguration } from "@/lib/domain/configurator";
import { getBackShots, getFrontShot, getGlassShot } from "@/lib/media/product-shots";
import type { RenderId } from "@/lib/media/renders.generated";

/** Las vistas que se arman con renders. La mesa la dibuja `DeskStage`. */
export type ImageView = "frente" | "dorso" | "vidrio";
export type StageView = ImageView | "mesa";

export function getStageImages(
  config: MonitorConfiguration,
  view: ImageView
): { base: RenderId; layers: RenderId[] } {
  if (view === "dorso") return getBackShots(config);
  return { base: view === "vidrio" ? getGlassShot(config) : getFrontShot(config), layers: [] };
}

/**
 * Cambia solo si hay otras imágenes para fundir. Los controles de la mesa no la
 * cambian: ahí el dibujo se mueve, incluso al girar el monitor.
 */
export function getStageKey(config: MonitorConfiguration, view: StageView): string {
  const { base, layers } = getStageImages(config, view === "mesa" ? "frente" : view);
  return [view, base, ...layers].join("/");
}

/** El texto alternativo: lo que se ve, con lo que se eligió. */
export function describeConfiguration(config: MonitorConfiguration, view: ImageView): string {
  const { alt } = configure.stage;
  const model = getModelById(config.modelId).name;
  if (view === "vidrio") return alt.glass[config.glassId](model);

  const support = config.standId === "vesa" ? alt.noStand : alt.stand(getStandById(config.standId).name);
  const extras = config.accessoryIds
    .filter((id) => view === "dorso" || id !== "tb5-cable")
    .map((id) => getAccessoryById(id).shortLabel);
  return alt.product(model, alt[view], support, extras);
}
