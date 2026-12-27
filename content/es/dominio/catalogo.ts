import { inSentence } from "../frases.ts";

/** Las cifras de la ficha que aparecen en alguna frase. */
interface Figures {
  ppi: number;
  refreshHz: number;
  powerDeliveryW: number;
  /** Cuánto más cuesta que el Feld 27, ya escrito: «USD 2.300». */
  premium: string;
}

/** Modelos, opciones y accesorios, los avisos del configurador y la tabla de `/comparar`. */
export const catalog = {
  models: {
    "feld-27": ({ refreshHz, powerDeliveryW }: Figures) => ({
      tagline: "Texto nítido, un solo cable y la mesa despejada.",
      bestFor: "Texto, diseño y código durante todo el día.",
      notFor: `No es para revisar HDR ni animación: no tiene zonas de atenuación y trabaja a ${refreshHz}\u00a0Hz.`,
      panelType: "IPS Black",
      backlightZones: "LED en el borde, sin zonas",
      contrastRatio: "2.000:1",
      colorGamut: ["99\u00a0% Display P3", "88\u00a0% Adobe RGB"],
      deltaE: "<\u00a01,2",
      bitDepth: "10 bits (8 + FRC)",
      ports: [`Thunderbolt 5 (${powerDeliveryW}\u00a0W)`, "DisplayPort 2.1", "2 USB-C"],
    }),

    "feld-32-ref": ({ powerDeliveryW, premium }: Figures) => ({
      tagline: "El mismo color, a cualquier hora.",
      bestFor: "Retoque, corrección de color y video HDR.",
      notFor: `No es para texto y planillas: el Feld 27 se ve casi igual de nítido y cuesta ${premium} menos.`,
      panelType: "IPS con Mini-LED",
      backlightZones: "2.304 zonas",
      contrastRatio: "1.000.000:1 con atenuación local",
      colorGamut: ["99\u00a0% Display P3", "98\u00a0% Adobe RGB"],
      deltaE: "<\u00a00,8",
      bitDepth: "10 bits nativos",
      ports: [`2 Thunderbolt 5 (${powerDeliveryW}\u00a0W)`, "DisplayPort 2.1", "2 USB-C", "Audio 3,5\u00a0mm"],
    }),

    "feld-38-wide": ({ ppi, powerDeliveryW }: Figures) => ({
      tagline: "La línea de tiempo entera, sin un marco en el medio.",
      bestFor: "Líneas de tiempo, mezclas y varias ventanas a la vez.",
      notFor: `No es para retoque fino ni letra chica: a ${ppi} píxeles por pulgada, de cerca se distinguen los píxeles.`,
      panelType: "IPS con Mini-LED",
      backlightZones: "512 zonas",
      contrastRatio: "120.000:1 con atenuación local",
      colorGamut: ["98\u00a0% Display P3", "87\u00a0% Adobe RGB"],
      deltaE: "<\u00a01,0",
      bitDepth: "10 bits (8 + FRC)",
      ports: [`2 Thunderbolt 5 (${powerDeliveryW}\u00a0W)`, "DisplayPort 2.1", "2 USB-C", "Audio 3,5\u00a0mm"],
    }),
  },

  inTheBox: (model: string) => [
    `Monitor ${model}`,
    "Cable Thunderbolt 5 trenzado de 1\u00a0m",
    "Cable DisplayPort 2.1 (DP80LL) de 2\u00a0m",
    "Cable de corriente de 2\u00a0m",
    "Paño de microfibra",
    "Informe de calibración de tu unidad",
  ],

  glass: {
    standard: {
      name: "Vidrio estándar",
      shortLabel: "Estándar",
      description:
        "Antirreflejo pulido. Es el más nítido y el de negros más profundos, siempre que no tengas una ventana a tu espalda.",
      reflectance: "Reflectancia de 1,6\u00a0%",
    },
    nano: {
      name: "Vidrio nano-texturizado",
      shortLabel: "Nano-texturizado",
      description:
        "Dispersa la luz en lugar de reflejarla: conviene si trabajás con una ventana a tu espalda. A cambio, con luz de sala los negros aclaran un poco y el texto pierde algo de filo.",
      reflectance: "Sin reflejos definidos",
    },
  },

  /** `travelMm` es lo que sube y baja la peana regulable. */
  stands: (travelMm: number) => ({
    fixed: {
      name: "Peana inclinable",
      shortLabel: "Inclinable",
      description: "Columna y base de aluminio macizo. La altura es fija.",
      adjustments: ["Inclinación de −5° a +25°"],
    },
    "pro-height": {
      name: "Peana regulable en altura",
      shortLabel: "Regulable en altura",
      description:
        "El collar se desliza por la columna y queda donde lo sueltes. La altura se lee en una escala grabada en el aluminio.",
      adjustments: [`${travelMm}\u00a0mm de recorrido en altura`, "Inclinación"],
    },
    "pro-pivot": {
      name: "Peana regulable con giro a vertical",
      shortLabel: "Altura y giro",
      description: "Suma un plato circular que pasa el monitor a vertical, sin herramientas.",
      adjustments: [`${travelMm}\u00a0mm de recorrido en altura`, "Inclinación", "Giro de 90°"],
    },
    vesa: {
      name: "Montaje VESA 100\u00a0× 100",
      shortLabel: "VESA, sin peana",
      description:
        "Cuatro tornillos M4 para el brazo o el soporte de pared que ya tengas. El monitor llega sin peana.",
      adjustments: ["Las que permita tu brazo"],
    },
  }),

  /** `lightBarPort` es el número del puerto que alimenta la barra de luz. */
  accessories: (lightBarPort: number) => ({
    "tb5-cable": {
      name: "Cable Thunderbolt 5 de 2\u00a0m",
      shortLabel: "Cable de 2\u00a0m",
      description:
        "El doble de largo que el de la caja, con el mismo rendimiento: hasta 120\u00a0Gbps para la imagen. Admite hasta 240\u00a0W de carga.",
    },
    "light-bar": {
      name: "Barra de luz",
      shortLabel: "Barra de luz",
      description: `Ilumina la mesa y no el vidrio. 5.000\u00a0K, CRI 97. Se apoya en el canto superior y se alimenta del puerto ${lightBarPort}.`,
    },
    "color-hood": {
      name: "Visera",
      shortLabel: "Visera",
      description:
        "Corta la luz del techo y la de los costados. Interior de terciopelo negro; se coloca con imanes en el canto superior y los laterales.",
    },
  }),

  /** Por qué una opción no va con un modelo. */
  incompatible: {
    portrait: (model: string, width: string) =>
      `El ${model} no gira a vertical: mide ${width} de ancho y, de pie, la columna no alcanza a despegarlo de la mesa.`,
    hood: (model: string, width: string) =>
      `Se fabrica para los modelos de 27″ y 32″. No cubre los ${width} del ${model}.`,
  },

  /** Lo que avisa el configurador cuando cambia algo por su cuenta: qué quedó y por qué. */
  notices: {
    portrait: (model: string, width: string) =>
      `Quedó la peana regulable en altura: el ${model} mide ${width} de ancho y no puede girar a vertical.`,
    hood: (model: string, width: string) =>
      `Quedó sin visera: se fabrica para 27″ y 32″, y no cubre los ${width} del ${model}.`,
    clash: (kept: string, removed: string) =>
      `Quedó la ${inSentence(kept)}, sin la ${inSentence(removed)}: las dos van en el canto superior.`,
    unknownModel: (model: string) => `No reconocimos el modelo del enlace: quedó el ${model}.`,
    unknownGlass: "No reconocimos el vidrio del enlace: quedó el estándar.",
    unknownStand: "No reconocimos el soporte del enlace: quedó la peana inclinable.",
    unknownAccessory: "No reconocimos algún accesorio del enlace: quedó afuera.",
  },

  specTable: {
    groups: {
      screen: "Pantalla",
      "light-and-color": "Luz y color",
      connection: "Conexión",
      body: "Cuerpo",
      price: "Precio",
    },
    rows: {
      size: "Tamaño visible",
      resolution: "Resolución",
      ppi: "Píxeles por pulgada",
      refresh: "Frecuencia",
      panel: "Panel",
      zones: "Zonas de atenuación",
      "sustained-brightness": "Brillo sostenido",
      "peak-brightness": "Brillo de pico",
      contrast: "Contraste",
      gamut: "Gama de color",
      "delta-e": "Precisión de color",
      "bit-depth": "Profundidad de color",
      ports: "Puertos",
      charging: "Carga por el cable",
      dimensions: "Medidas sin peana",
      weight: "Peso sin peana",
      stands: "Peanas",
      portrait: "Gira a vertical",
      hood: "Visera",
      "base-price": "Con vidrio estándar y peana inclinable",
    },
    portrait: { yes: "Sí, con la peana de altura y giro", no: "No" },
    hood: { yes: "Opcional", no: "No disponible" },
  },
} as const;
