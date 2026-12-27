import { purchase } from "../../content/dominio.ts";
import { GLASS_OPTIONS, MODELS, STAND_OPTIONS } from "./catalog.ts";
import { resolveConfiguration, type MonitorConfiguration } from "./configurator.ts";

export interface CartItem {
  key: string;
  config: MonitorConfiguration;
  unitPriceUsd: number;
  quantity: number;
}

export interface CartSummary {
  itemCount: number;
  subtotalUsd: number;
  studioDiscountRate: number;
  studioDiscountUsd: number;
  hasStudioDiscount: boolean;
  shippingUsd: number;
  freeShippingRemainingUsd: number;
  totalUsd: number;
}

export const MAX_ITEM_QUANTITY = 10;
export const STUDIO_DISCOUNT_MIN_UNITS = 2;
export const STUDIO_DISCOUNT_RATE = 0.08;
export const FREE_SHIPPING_THRESHOLD_USD = 2000;
export const FLAT_SHIPPING_USD = 45;

/** Una cantidad que se puede pedir: entera, de 1 al máximo. Lo que no es un número cuenta como 1. */
export function clampQuantity(quantity: number): number {
  return Math.min(MAX_ITEM_QUANTITY, Math.max(1, Math.floor(quantity) || 1));
}

export function addItemToCart(
  items: readonly CartItem[],
  config: Partial<MonitorConfiguration>,
  quantity = 1
): CartItem[] {
  const { config: resolved, configKey: key, unitPriceUsd } = resolveConfiguration(config);
  const added = clampQuantity(quantity);

  if (!items.some((item) => item.key === key)) {
    return [...items, { key, config: resolved, unitPriceUsd, quantity: added }];
  }
  return items.map((item) =>
    item.key === key
      ? { ...item, unitPriceUsd, quantity: clampQuantity(item.quantity + added) }
      : item
  );
}

/**
 * Cambia un renglón por otra configuración sin moverlo de lugar. Si esa
 * configuración ya estaba en otro renglón, los junta. Si el renglón ya no está,
 * la agrega.
 */
export function replaceItemInCart(
  items: readonly CartItem[],
  key: string,
  config: Partial<MonitorConfiguration>,
  quantity: number
): CartItem[] {
  if (!items.some((item) => item.key === key)) return addItemToCart(items, config, quantity);

  const [replacement] = addItemToCart([], config, quantity);
  const twin = items.find((item) => item.key === replacement.key && item.key !== key);
  const merged = twin ? addItemToCart([replacement], config, twin.quantity)[0] : replacement;
  return items.filter((item) => item !== twin).map((item) => (item.key === key ? merged : item));
}

export function updateItemQuantity(
  items: readonly CartItem[],
  key: string,
  nextQuantity: number
): CartItem[] {
  if (nextQuantity < 1) return removeItemFromCart(items, key);
  const quantity = clampQuantity(nextQuantity);
  return items.map((item) => (item.key === key ? { ...item, quantity } : item));
}

export function removeItemFromCart(
  items: readonly CartItem[],
  key: string
): CartItem[] {
  return items.filter((item) => item.key !== key);
}

/**
 * Reconstruye el carrito con datos que no controlamos: lo que quedó guardado en
 * el navegador o lo que trae un enlace. De cada renglón se usan solo las opciones
 * y la cantidad; la clave y el precio se calculan de nuevo con el catálogo.
 */
export function restoreCart(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];

  let items: CartItem[] = [];
  for (const entry of raw) {
    const { modelId, glassId, standId, accessoryIds } = entry?.config ?? {};
    const quantity = entry?.quantity;
    // `resolveConfiguration` completa lo que no conoce con la configuración
    // inicial. Acá no sirve: sería cobrar algo que nadie eligió.
    const isKnown =
      MODELS.some(({ id }) => id === modelId) &&
      GLASS_OPTIONS.some(({ id }) => id === glassId) &&
      STAND_OPTIONS.some(({ id }) => id === standId);

    if (isKnown && typeof quantity === "number" && quantity >= 1) {
      const accessories = Array.isArray(accessoryIds) ? accessoryIds : [];
      items = addItemToCart(items, { modelId, glassId, standId, accessoryIds: accessories }, quantity);
    }
  }
  return items;
}

export type DeliveryMode = "shipping" | "pickup";

export function calculateCartSummary(
  items: readonly CartItem[],
  deliveryMode: DeliveryMode = "shipping"
): CartSummary {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalUsd = items.reduce(
    (sum, item) => sum + item.unitPriceUsd * item.quantity,
    0
  );

  const hasStudioDiscount = itemCount >= STUDIO_DISCOUNT_MIN_UNITS;
  const studioDiscountUsd = hasStudioDiscount
    ? Math.round(subtotalUsd * STUDIO_DISCOUNT_RATE)
    : 0;

  const afterDiscount = Math.max(0, subtotalUsd - studioDiscountUsd);
  const isPickup = deliveryMode === "pickup";

  const shippingUsd =
    isPickup || itemCount === 0
      ? 0
      : afterDiscount >= FREE_SHIPPING_THRESHOLD_USD
        ? 0
        : FLAT_SHIPPING_USD;

  const freeShippingRemainingUsd = isPickup
    ? 0
    : itemCount === 0
      ? FREE_SHIPPING_THRESHOLD_USD
      : Math.max(0, FREE_SHIPPING_THRESHOLD_USD - afterDiscount);

  const totalUsd = afterDiscount + shippingUsd;

  return {
    itemCount,
    subtotalUsd,
    studioDiscountRate: STUDIO_DISCOUNT_RATE,
    studioDiscountUsd,
    hasStudioDiscount,
    shippingUsd,
    freeShippingRemainingUsd,
    totalUsd,
  };
}

export interface CheckoutFormInput {
  fullName: string;
  email: string;
  cityCountry: string;
  deliveryMode: DeliveryMode;
}

export type CheckoutFormErrors = Partial<Record<keyof CheckoutFormInput, string>>;

const copy = purchase.errors;

/** Qué hay que corregir en un correo, o `null` si está bien escrito. */
export function getEmailError(email: string): string | null {
  const value = email.trim();
  if (value === "") return copy.email.missing;
  return /^[^\s@<>]+@([^\s@.]+\.)+[\p{L}\p{M}\d-]{2,}$/u.test(value) ? null : copy.email.invalid;
}

export function validateCheckoutForm(input: CheckoutFormInput): {
  valid: boolean;
  errors: CheckoutFormErrors;
} {
  const errors: CheckoutFormErrors = {};

  if (input.fullName.trim().length < 2) {
    errors.fullName = copy.fullName;
  }

  const emailError = getEmailError(input.email);
  if (emailError) errors.email = emailError;

  if (input.deliveryMode !== "shipping" && input.deliveryMode !== "pickup") {
    errors.deliveryMode = copy.deliveryMode;
  }

  if (input.deliveryMode === "shipping" && input.cityCountry.trim().length < 3) {
    errors.cityCountry = copy.cityCountry;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function createDemoOrderCode(now = new Date()): string {
  return `FLD-${now.getFullYear()}-${1000 + (now.getTime() % 9000)}`;
}
