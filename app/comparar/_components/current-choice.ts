import {
  CURRENT_MONITORS,
  getCurrentMonitorById,
  getCurrentMonitorDimensions,
  type CurrentMonitorId,
} from "@/lib/domain/current-monitors";
import { mmToCm } from "@/lib/domain/product-geometry";

/** Los valores de `?hoy=`. */
export type CurrentChoice = CurrentMonitorId | "ninguno";

/** El monitor de hoy, con lo que se muestra de él. */
export interface Today {
  id: CurrentMonitorId;
  label: string;
  ppi: number;
  widthCm: number;
}

/** El caso más discutible: ya es 4K, así que la respuesta no es obvia. */
const STARTING_CHOICE: CurrentChoice = "27-4k";

export function parseCurrentChoice(raw: string | null): CurrentChoice {
  if (raw === "ninguno") return raw;
  return CURRENT_MONITORS.find(({ id }) => id === raw)?.id ?? STARTING_CHOICE;
}

export function getToday(choice: CurrentChoice): Today | null {
  if (choice === "ninguno") return null;
  const { ppi, widthMm } = getCurrentMonitorDimensions(choice);
  return {
    id: choice,
    label: getCurrentMonitorById(choice).label,
    ppi,
    widthCm: mmToCm(widthMm),
  };
}
