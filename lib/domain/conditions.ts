import { purchase as copy } from "../../content/dominio.ts";
import type { DeliveryMode } from "./cart.ts";
import type { MonitorConfiguration } from "./configurator.ts";

/** Condiciones de compra y plazos de despacho. Los repiten el sitio y la proforma. */

export type ConditionId = "garantia" | "pixeles" | "devolucion" | "despacho" | "impuestos";

export interface PurchaseCondition {
  id: ConditionId;
  title: string;
  /** La condición completa, en un renglón. Se lee sola o después del título. */
  summary: string;
  /** El motivo, o lo que pasa después. */
  detail: string;
}

export interface DispatchEstimate {
  minBusinessDays: number;
  maxBusinessDays: number;
  /** Por qué tarda más que lo habitual, o `null` si no tarda más. */
  reason: string | null;
}

const STANDARD_DISPATCH: DispatchEstimate = {
  minBusinessDays: 3,
  maxBusinessDays: 5,
  reason: null,
};

const NANO_DISPATCH: DispatchEstimate = {
  minBusinessDays: 10,
  maxBusinessDays: 12,
  reason: copy.dispatch.nanoReason,
};

const formatRange = ({ minBusinessDays, maxBusinessDays }: DispatchEstimate): string =>
  copy.dispatch.days(minBusinessDays, maxBusinessDays);

const texts = copy.conditions(formatRange(STANDARD_DISPATCH), formatRange(NANO_DISPATCH));

export const CONDITIONS: readonly PurchaseCondition[] = (
  ["garantia", "pixeles", "devolucion", "despacho", "impuestos"] as const
).map((id) => ({ id, ...texts[id] }));

export function getConditionById(id: ConditionId): PurchaseCondition {
  const condition = CONDITIONS.find((item) => item.id === id);
  if (!condition) throw new Error(`Condición desconocida: ${id}`);
  return condition;
}

export function getDispatchEstimate(config: MonitorConfiguration): DispatchEstimate {
  return config.glassId === "nano" ? NANO_DISPATCH : STANDARD_DISPATCH;
}

export function formatDispatch(estimate: DispatchEstimate, deliveryMode: DeliveryMode = "shipping"): string {
  return copy.dispatch[deliveryMode](formatRange(estimate));
}

/** Plazo de un pedido entero. Si mezcla vidrios, dice los dos. */
export function formatOrderDispatch(
  configs: readonly MonitorConfiguration[],
  deliveryMode: DeliveryMode = "shipping"
): string {
  const estimates = new Set(configs.map(getDispatchEstimate));
  if (!estimates.has(NANO_DISPATCH)) return formatDispatch(STANDARD_DISPATCH, deliveryMode);
  if (!estimates.has(STANDARD_DISPATCH)) return formatDispatch(NANO_DISPATCH, deliveryMode);
  return copy.dispatch.mixed(formatDispatch(STANDARD_DISPATCH, deliveryMode), formatRange(NANO_DISPATCH));
}
