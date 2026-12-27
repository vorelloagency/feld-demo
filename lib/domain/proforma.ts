import { DATE_LOCALE, purchase } from "../../content/dominio.ts";
import type { BillingInput } from "./billing.ts";
import { calculateCartSummary, restoreCart, type CartItem, type DeliveryMode } from "./cart.ts";
import { getModelById } from "./catalog.ts";
import { formatOrderDispatch, getConditionById } from "./conditions.ts";
import { getOptionNames, type QuoteLine } from "./share.ts";

const copy = purchase.proforma;

export interface ProformaLine {
  description: string;
  /** Vidrio, soporte y accesorios. */
  details: readonly string[];
  quantity: number;
  unitUsd: number;
  totalUsd: number;
}

export interface ProformaTotal {
  label: string;
  /** El descuento va en negativo, así los importes suman el total. */
  amountUsd: number;
}

export interface Proforma {
  /** «FP-20261223-7C1E»: la fecha y un sello corto que sale del pedido. */
  number: string;
  issuedOn: string;
  validUntil: string;
  seller: readonly string[];
  /** Vacío si no hay datos fiscales. */
  buyer: readonly string[];
  lines: readonly ProformaLine[];
  /** Subtotal, descuento por cantidad si corresponde, envío y total. */
  totals: readonly ProformaTotal[];
  totalUsd: number;
  dispatch: string;
  notes: readonly string[];
}

const VALIDITY_DAYS = 15;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Zona fija: el servidor y el navegador tienen que escribir la misma fecha. */
const TIME_ZONE = "America/Argentina/Buenos_Aires";
const LONG_DATE = new Intl.DateTimeFormat(DATE_LOCALE, { dateStyle: "long", timeZone: TIME_ZONE });
/** La fecha del número, igual en todos los idiomas: en Suecia se escribe «2026-12-23». */
const NUMBER_DATE = new Intl.DateTimeFormat("sv-SE", { timeZone: TIME_ZONE });

const NOTES: readonly string[] = [
  copy.notes.prices,
  ...(["despacho", "garantia", "devolucion"] as const).map((id) => {
    const { title, summary } = getConditionById(id);
    return `${title}: ${summary}`;
  }),
  copy.notes.demo,
];

/** Cuatro cifras que dependen de los renglones, en cualquier orden, y de la entrega (FNV-1a). */
function getStamp(items: readonly CartItem[], deliveryMode: DeliveryMode): string {
  const text = [...items.map(({ key, quantity }) => `${key}×${quantity}`).sort(), deliveryMode].join("\n");
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  }
  return ((hash ^ (hash >>> 16)) & 0xffff).toString(16).toUpperCase().padStart(4, "0");
}

function getNumber(items: readonly CartItem[], deliveryMode: DeliveryMode, issuedAt: Date): string {
  const date = NUMBER_DATE.format(issuedAt).replaceAll("-", "");
  return `FP-${date}-${getStamp(items, deliveryMode)}`;
}

function describeBuyer(billing: BillingInput): string[] {
  const taxId = billing.taxId.trim();
  return [
    billing.legalName.trim(),
    taxId && copy.taxId(taxId),
    billing.country.trim(),
    billing.contactEmail.trim(),
  ].filter(Boolean);
}

export function buildProforma({
  lines,
  deliveryMode,
  billing,
  issuedAt,
}: {
  lines: readonly QuoteLine[];
  deliveryMode: DeliveryMode;
  billing: BillingInput | null;
  issuedAt: Date;
}): Proforma {
  // Pasa por el carrito para que precios, topes y totales salgan de un solo lugar.
  const items = restoreCart(lines);
  const summary = calculateCartSummary(items, deliveryMode);

  const totals: ProformaTotal[] = [{ label: copy.totals.subtotal, amountUsd: summary.subtotalUsd }];
  if (summary.hasStudioDiscount) {
    totals.push({ label: copy.totals.discount, amountUsd: -summary.studioDiscountUsd });
  }
  totals.push(
    { label: copy.totals.shipping, amountUsd: summary.shippingUsd },
    { label: copy.totals.total, amountUsd: summary.totalUsd }
  );

  const dispatch = formatOrderDispatch(
    items.map(({ config }) => config),
    deliveryMode
  );

  return {
    number: getNumber(items, deliveryMode, issuedAt),
    issuedOn: LONG_DATE.format(issuedAt),
    validUntil: LONG_DATE.format(issuedAt.getTime() + VALIDITY_DAYS * DAY_MS),
    seller: [copy.seller],
    buyer: billing ? describeBuyer(billing) : [],
    lines: items.map(({ config, quantity, unitPriceUsd }) => ({
      description: copy.monitor(getModelById(config.modelId).name),
      details: getOptionNames(config),
      quantity,
      unitUsd: unitPriceUsd,
      totalUsd: unitPriceUsd * quantity,
    })),
    totals,
    totalUsd: summary.totalUsd,
    dispatch: deliveryMode === "pickup" ? copy.pickup(dispatch) : dispatch,
    notes: NOTES,
  };
}
