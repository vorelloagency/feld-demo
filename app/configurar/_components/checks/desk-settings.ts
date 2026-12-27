import { getModelById } from "@/lib/domain/catalog";
import type { MonitorConfiguration } from "@/lib/domain/configurator";
import type { DeskInput, DeskWidthCm } from "@/lib/domain/desk";

export interface DeskSettings {
  deskWidthCm: DeskWidthCm;
  withLaptop: boolean;
  /** Lo que se pidió. Se recuerda aunque la peana elegida no gire: ver `getDeskInput`. */
  vertical: boolean;
}

export const DEFAULT_DESK: DeskSettings = { deskWidthCm: 140, withLaptop: true, vertical: false };

/** Para usarlo en vertical tienen que girar el modelo y también lo que lo sostiene. */
export function canRotate({ modelId, standId }: MonitorConfiguration): boolean {
  return getModelById(modelId).supportsPivot && (standId === "pro-pivot" || standId === "vesa");
}

/** La mesa que corresponde calcular para una configuración. */
export function getDeskInput(config: MonitorConfiguration, settings: DeskSettings): DeskInput {
  return {
    ...settings,
    modelId: config.modelId,
    vertical: settings.vertical && canRotate(config),
    mount: config.standId === "vesa" ? "arm" : "stand",
  };
}
