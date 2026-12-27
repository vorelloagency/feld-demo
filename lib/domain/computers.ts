import { computers as copy } from "../../content/dominio.ts";
import { getModelById, type ModelId } from "./catalog.ts";
import { PANEL_GEOMETRY } from "./product-geometry.ts";

/**
 * «¿Qué computadora tenés?»
 *
 * Regla única: un modo se confirma solo si entra, en ancho, alto y píxeles por
 * segundo, en el máximo que el fabricante publica para esa conexión. Lo que no
 * entra no se promete: se consulta. Fuentes leídas en diciembre de 2026.
 */

export interface VideoMode {
  horizontalPx: number;
  verticalPx: number;
  hz: number;
}

export type ComputerId =
  | "mac-m1-m2"
  | "mac-m3-m4"
  | "mac-m5-m6"
  | "pc-rtx-50"
  | "pc-rtx-30-40"
  | "pc-radeon-9000"
  | "pc-thunderbolt-5"
  | "pc-thunderbolt-4"
  | "hdmi-only"
  | "other";

export type ConnectionId = "thunderbolt" | "displayport" | "hdmi" | "desconocida";

export interface Source {
  label: string;
  url: string;
}

export interface ComputerOption {
  id: ComputerId;
  /** Título del grupo en la lista. */
  group: string;
  label: string;
  detail: string;
  connection: ConnectionId;
  maker: string;
  publishedModes: readonly VideoMode[];
  /** Capacidad útil del enlace de imagen, si el fabricante la publica. */
  payloadGbps: number | null;
  sources: readonly Source[];
}

/** DisplayPort 1.4: cuatro carriles HBR3 con codificación 8b/10b. */
const DP_14_PAYLOAD_GBPS = 25.92;
/** DisplayPort 2.1 UHBR20: carga útil que publica VESA. */
const DP_21_PAYLOAD_GBPS = 77.37;

const mode = (horizontalPx: number, verticalPx: number, hz: number): VideoMode => ({
  horizontalPx,
  verticalPx,
  hz,
});

/** Los que publican «6K» sin aclarar los píxeles: se toma el 16:9 más chico que se vende, a 60 Hz. */
const UNSPECIFIED_6K = mode(6016, 3384, 60);

const { groups, list, sources } = copy;

const apple = (label: string, id: number): Source => ({
  label,
  url: `https://support.apple.com/en-us/${id}`,
});

const INTEL_THUNDERBOLT_5: Source = {
  label: sources.thunderbolt5,
  url: "https://intel.com/content/dam/www/central-libraries/us/en/documents/2023-09/thunderbolt-5-technology-brief.pdf",
};

const NVIDIA_COMPARE: Source = {
  label: sources.geForce,
  url: "https://www.nvidia.com/en-us/geforce/graphics-cards/compare/",
};

export const COMPUTERS: readonly ComputerOption[] = [
  {
    id: "mac-m5-m6",
    group: groups.mac,
    ...list["mac-m5-m6"],
    connection: "thunderbolt",
    maker: "Apple",
    publishedModes: [mode(6144, 3456, 60), mode(5120, 2880, 120)],
    payloadGbps: null,
    sources: [apple(sources.macBookProM6, 149456), apple(sources.macBookProM4, 149474)],
  },
  {
    id: "mac-m3-m4",
    group: groups.mac,
    ...list["mac-m3-m4"],
    connection: "thunderbolt",
    maker: "Apple",
    publishedModes: [mode(6144, 3456, 60)],
    payloadGbps: null,
    sources: [apple(sources.macBookProM3, 149477), apple(sources.macBookProM2, 149476)],
  },
  {
    id: "mac-m1-m2",
    group: groups.mac,
    ...list["mac-m1-m2"],
    connection: "thunderbolt",
    maker: "Apple",
    publishedModes: [UNSPECIFIED_6K],
    payloadGbps: null,
    sources: [apple(sources.macBookAirM1, 111883), apple(sources.macBookAirM2, 111867)],
  },
  {
    id: "pc-rtx-50",
    group: groups.pc,
    ...list["pc-rtx-50"],
    connection: "displayport",
    maker: "NVIDIA",
    publishedModes: [mode(7680, 4320, 165), mode(3840, 2160, 480)],
    payloadGbps: DP_21_PAYLOAD_GBPS,
    sources: [NVIDIA_COMPARE],
  },
  {
    id: "pc-rtx-30-40",
    group: groups.pc,
    ...list["pc-rtx-30-40"],
    connection: "displayport",
    maker: "NVIDIA",
    publishedModes: [mode(7680, 4320, 60), mode(3840, 2160, 240)],
    payloadGbps: DP_14_PAYLOAD_GBPS,
    sources: [NVIDIA_COMPARE],
  },
  {
    id: "pc-radeon-9000",
    group: groups.pc,
    ...list["pc-radeon-9000"],
    connection: "displayport",
    maker: "AMD",
    publishedModes: [mode(7680, 4320, 144)],
    payloadGbps: null,
    sources: [
      {
        label: sources.radeon,
        url: "https://newsroom.amd.com/news/amd-unveils-next-generation-amd-rdna-4-architectu.html",
      },
    ],
  },
  {
    id: "pc-thunderbolt-5",
    group: groups.pc,
    ...list["pc-thunderbolt-5"],
    connection: "thunderbolt",
    maker: "Intel",
    publishedModes: [UNSPECIFIED_6K],
    payloadGbps: null,
    sources: [INTEL_THUNDERBOLT_5],
  },
  {
    id: "pc-thunderbolt-4",
    group: groups.pc,
    ...list["pc-thunderbolt-4"],
    connection: "thunderbolt",
    maker: "Intel",
    publishedModes: [mode(3840, 2160, 60)],
    payloadGbps: null,
    sources: [INTEL_THUNDERBOLT_5],
  },
  {
    id: "hdmi-only",
    group: groups.other,
    ...list["hdmi-only"],
    connection: "hdmi",
    maker: "",
    publishedModes: [],
    payloadGbps: null,
    sources: [],
  },
  {
    id: "other",
    group: groups.other,
    ...list.other,
    connection: "desconocida",
    maker: "",
    publishedModes: [],
    payloadGbps: null,
    sources: [],
  },
];

export function getComputerById(id: ComputerId): ComputerOption {
  const computer = COMPUTERS.find((option) => option.id === id);
  if (!computer) throw new Error(`Computadora no encontrada: ${id}`);
  return computer;
}

const pixelRate = (m: VideoMode) => m.horizontalPx * m.verticalPx * m.hz;

/** ¿El modo entra en lo que el fabricante ya publica? */
export function isCovered(target: VideoMode, published: readonly VideoMode[]): boolean {
  const fitsSize = published.some(
    (m) => m.horizontalPx >= target.horizontalPx && m.verticalPx >= target.verticalPx
  );
  const fitsRate = published.some((m) => pixelRate(m) >= pixelRate(target));
  return fitsSize && fitsRate;
}

/** Datos de imagen sin comprimir, con los tiempos CVT-RB2 y 10 bits por canal. */
export function getVideoBandwidthGbps({ horizontalPx, verticalPx, hz }: VideoMode): number {
  const minBlankingUs = 460;
  const lineUs = (1_000_000 / hz - minBlankingUs) / verticalPx;
  const totalLines = verticalPx + Math.floor(minBlankingUs / lineUs) + 1;
  return (hz * totalLines * (horizontalPx + 80) * 30) / 1e9;
}

export type Verdict = "confirmado" | "consultar" | "incompatible";

export interface ComputerCheck {
  verdict: Verdict;
  /** Frecuencia confirmada a resolución nativa. */
  hz: number | null;
  /** `null` cuando el fabricante no publica la capacidad del enlace. */
  signal: "sin comprimir" | "comprimida con DSC" | null;
  headline: string;
  explanation: string;
  cable: string | null;
  /** Vatios que el monitor entrega a la computadora por el mismo cable. */
  chargeW: number | null;
  chargeNote: string | null;
  sources: readonly Source[];
}

const BASE_HZ = 60;
/** Cargador que trae la MacBook Pro de 16″. */
const LARGEST_LAPTOP_CHARGER_W = 140;

const CABLE_BY_CONNECTION: Partial<Record<ConnectionId, string>> = copy.cable;

const formatMode = (m: VideoMode) => copy.mode(m.horizontalPx, m.verticalPx, m.hz);

function getChargeNote(computer: ComputerOption, chargeW: number | null): string | null {
  if (computer.connection === "displayport") return copy.charge.displayport;
  if (chargeW === null) return null;
  if (computer.maker === "Apple" && chargeW < LARGEST_LAPTOP_CHARGER_W) {
    return copy.charge.slow(LARGEST_LAPTOP_CHARGER_W, chargeW);
  }
  return null;
}

function explainDoubt({ maker, publishedModes }: ComputerOption, needed: string): string {
  if (publishedModes.length === 0) return copy.unconfirmed.noData(needed);
  return publishedModes.includes(UNSPECIFIED_6K)
    ? copy.unconfirmed.unspecified6K(maker, needed)
    : copy.unconfirmed.notCovered(maker, needed);
}

export function checkComputer(modelId: ModelId, computerId: ComputerId): ComputerCheck {
  const model = getModelById(modelId);
  const computer = getComputerById(computerId);
  const { horizontalPx, verticalPx } = PANEL_GEOMETRY[modelId];
  const at = (hz: number): VideoMode => ({ horizontalPx, verticalPx, hz });
  const panelHz = model.refreshHz;
  const chargeW = computer.connection === "thunderbolt" ? model.powerDeliveryW : null;

  const shared = {
    cable: CABLE_BY_CONNECTION[computer.connection] ?? null,
    chargeW,
    chargeNote: getChargeNote(computer, chargeW),
    sources: computer.sources,
  };

  if (computer.connection === "hdmi") {
    return {
      ...shared,
      verdict: "incompatible",
      hz: null,
      signal: null,
      headline: copy.hdmi.headline(model.name),
      explanation: copy.hdmi.explanation,
    };
  }

  const hz = [panelHz, BASE_HZ].find((rate) => isCovered(at(rate), computer.publishedModes)) ?? null;

  if (hz === null) {
    return {
      ...shared,
      verdict: "consultar",
      hz: null,
      signal: null,
      headline: copy.unconfirmed.headline,
      explanation: explainDoubt(computer, formatMode(at(BASE_HZ))),
    };
  }

  const confirmed = at(hz);
  return {
    ...shared,
    verdict: "confirmado",
    hz,
    signal:
      computer.payloadGbps === null
        ? null
        : getVideoBandwidthGbps(confirmed) <= computer.payloadGbps
          ? "sin comprimir"
          : "comprimida con DSC",
    headline: formatMode(confirmed),
    explanation: hz === panelHz ? copy.confirmed.full : copy.confirmed.partial(panelHz, computer.maker, hz),
  };
}
