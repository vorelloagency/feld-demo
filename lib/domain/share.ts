import { purchase } from "../../content/dominio.ts";
import { addItemToCart, calculateCartSummary, clampQuantity, restoreCart } from "./cart.ts";
import { getAccessoryById, getGlassById, getModelById, getStandById } from "./catalog.ts";
import { configToSearchParams, type MonitorConfiguration } from "./configurator.ts";
import { formatUsd } from "./format.ts";

/** Arma y lee enlaces que llevan configuraciones y cantidades. Nunca datos personales ni fiscales. */

export interface QuoteLine {
  config: MonitorConfiguration;
  quantity: number;
}

/** Lo que llega de la URL, en el navegador o en el servidor. */
type QueryParams = URLSearchParams | Record<string, string | string[] | undefined>;

function getAll(params: QueryParams, name: string): string[] {
  if (params instanceof URLSearchParams) return params.getAll(name);
  return [params[name] ?? []].flat();
}

/** `URLSearchParams` codifica «~» y «,» aunque una URL los admite. Así el enlace se puede leer. */
function toQueryString(params: URLSearchParams): string {
  return params.toString().replaceAll("%7E", "~").replaceAll("%2C", ",");
}

/** Un parámetro `item` por renglón: `modelo~vidrio~soporte~accesorios~cantidad`. */
export function linesToSearchParams(lines: readonly QuoteLine[]): URLSearchParams {
  const params = new URLSearchParams();
  for (const { config, quantity } of lines) {
    const accessories = config.accessoryIds.join(",");
    params.append(
      "item",
      [config.modelId, config.glassId, config.standId, accessories, quantity].join("~")
    );
  }
  return params;
}

export function parseLinesFromSearchParams(params: QueryParams): QuoteLine[] {
  const entries = getAll(params, "item")
    .map((item) => item.split("~"))
    .filter((parts) => parts.length === 5)
    .map(([modelId, glassId, standId, accessories, quantity]) => ({
      config: { modelId, glassId, standId, accessoryIds: accessories.split(",") },
      quantity: Number(quantity),
    }));

  // El carrito ya sabe descartar lo que no existe y juntar lo repetido: por largo
  // que sea el enlace, no salen más renglones que configuraciones posibles.
  return restoreCart(entries).map(({ config, quantity }) => ({ config, quantity }));
}

export function buildProformaPath(lines: readonly QuoteLine[]): string {
  return `/proforma?${toQueryString(linesToSearchParams(lines))}`;
}

/** La página de configurar, con todo ya elegido. `editing` es la clave del renglón del carrito que se cambia. */
export function buildConfigurePath(
  config: MonitorConfiguration,
  quantity = 1,
  editing: string | null = null
): string {
  const params = configToSearchParams(config);
  if (quantity > 1) params.set("cant", String(quantity));
  if (editing) params.set("editar", editing);
  return `/configurar?${toQueryString(params)}`;
}

/** Enlace para quien tiene que aprobar la compra: abre la configuración con su cantidad. */
export function buildApprovalPath(config: MonitorConfiguration, quantity: number): string {
  const params = configToSearchParams(config);
  params.set("cant", String(quantity));
  params.set("para", "aprobar");
  return `/configurar?${toQueryString(params)}`;
}

export function readApprovalParams(params: QueryParams): {
  forApproval: boolean;
  quantity: number;
} {
  return {
    forApproval: getAll(params, "para")[0] === "aprobar",
    quantity: clampQuantity(Number(getAll(params, "cant")[0])),
  };
}

/** Vidrio, soporte y accesorios elegidos, con sus nombres del catálogo. */
export function getOptionNames(config: MonitorConfiguration): string[] {
  return [
    getGlassById(config.glassId).name,
    getStandById(config.standId).name,
    ...config.accessoryIds.map((id) => getAccessoryById(id).name),
  ];
}

/** Los renglones terminan en `\r\n` porque así los pide `mailto:` (RFC 6068). */
export function buildApprovalEmail({
  url,
  config,
  quantity,
}: {
  url: string;
  config: MonitorConfiguration;
  quantity: number;
}): { subject: string; body: string } {
  const { itemCount, hasStudioDiscount, totalUsd } = calculateCartSummary(
    addItemToCart([], config, quantity)
  );
  const { subject, body } = purchase.approvalEmail({
    quantity: itemCount,
    model: getModelById(config.modelId).name,
    options: getOptionNames(config),
    total: formatUsd(totalUsd),
    hasDiscount: hasStudioDiscount,
    url,
  });
  return { subject, body: body.join("\r\n") };
}
