// Archivo generado por scripts/build-media.mjs. No lo edites a mano.

export interface RenderFile {
  /** Tamaño del archivo más grande, en píxeles. */
  width: number;
  height: number;
  widths: readonly number[];
  hash: string;
  /** Las tomas sin transparencia están también en AVIF; el resto, solo en WebP. */
  avif?: true;
  /** Lo que abarca la toma en milímetros y a qué altura de la mesa empieza. */
  frame?: { widthMm: number; heightMm: number; bottomMm: number };
}

export const RENDERS = {
  "sala-manana": { width: 2880, height: 1800, widths: [1440, 2160, 2880], hash: "ffa7266c", avif: true },
  "sala-ancha-manana": { width: 4276, height: 1800, widths: [1920, 2880, 4276], hash: "b236b1d4", avif: true },
  "sala-v-manana": { width: 1428, height: 2100, widths: [750, 1080, 1428], hash: "768415d0", avif: true },
  "sala-mediodia": { width: 2880, height: 1800, widths: [1440, 2160, 2880], hash: "90b869c1", avif: true },
  "sala-ancha-mediodia": { width: 4276, height: 1800, widths: [1920, 2880, 4276], hash: "a597e469", avif: true },
  "sala-v-mediodia": { width: 1428, height: 2100, widths: [750, 1080, 1428], hash: "83328108", avif: true },
  "sala-tarde": { width: 2880, height: 1800, widths: [1440, 2160, 2880], hash: "6b0ff38c", avif: true },
  "sala-ancha-tarde": { width: 4276, height: 1800, widths: [1920, 2880, 4276], hash: "b7cc85c3", avif: true },
  "sala-v-tarde": { width: 1428, height: 2100, widths: [750, 1080, 1428], hash: "4390dc1c", avif: true },
  "sala-noche": { width: 2880, height: 1800, widths: [1440, 2160, 2880], hash: "22ba98af", avif: true },
  "sala-ancha-noche": { width: 4276, height: 1800, widths: [1920, 2880, 4276], hash: "35dc2588", avif: true },
  "sala-v-noche": { width: 1428, height: 2100, widths: [750, 1080, 1428], hash: "a30b65eb", avif: true },
  "carta": { width: 2880, height: 1800, widths: [1440, 2160, 2880], hash: "7bf3a78b", avif: true },
  "carta-ancha": { width: 4276, height: 1800, widths: [1920, 2880, 4276], hash: "b96db81b", avif: true },
  "carta-v": { width: 1260, height: 2730, widths: [640, 945, 1260], hash: "690edc3c", avif: true },
  "papeles": { width: 960, height: 1142, widths: [480, 960], hash: "77ed489a", avif: true },
  "papeles-v": { width: 960, height: 405, widths: [480, 960], hash: "669570e1", avif: true },
  "puertos": { width: 2400, height: 1500, widths: [1200, 1800, 2400], hash: "a949e594" },
  "puertos-cable": { width: 2400, height: 1500, widths: [800, 1600, 2400], hash: "a6adb615" },
  "reposo-dorso": { width: 2160, height: 1620, widths: [1080, 1620, 2160], hash: "b55f57d6", frame: { widthMm: 980, heightMm: 735, bottomMm: -105.5 } },
  "frente-27-peana": { width: 1385, height: 1160, widths: [480, 960, 1385], hash: "dc250b8e", frame: { widthMm: 692.736, heightMm: 580, bottomMm: -25 } },
  "frente-27-peana-barra": { width: 1385, height: 1160, widths: [480, 960, 1385], hash: "37b81405", frame: { widthMm: 692.736, heightMm: 580, bottomMm: -25 } },
  "frente-27-peana-visera": { width: 1385, height: 1160, widths: [480, 960, 1385], hash: "30f48963", frame: { widthMm: 692.736, heightMm: 580, bottomMm: -25 } },
  "frente-27-vesa": { width: 1385, height: 1160, widths: [480, 960, 1385], hash: "4dc7ebc0", frame: { widthMm: 692.736, heightMm: 580, bottomMm: -25 } },
  "frente-27-vesa-barra": { width: 1385, height: 1160, widths: [480, 960, 1385], hash: "c931d3b2", frame: { widthMm: 692.736, heightMm: 580, bottomMm: -25 } },
  "frente-27-vesa-visera": { width: 1385, height: 1160, widths: [480, 960, 1385], hash: "8e0bfa62", frame: { widthMm: 692.736, heightMm: 580, bottomMm: -25 } },
  "frente-27-vertical": { width: 863, height: 1600, widths: [480, 863], hash: "8cf420fb", frame: { widthMm: 431.664, heightMm: 800, bottomMm: -25 } },
  "frente-27-vertical-vesa": { width: 863, height: 1600, widths: [480, 863], hash: "bf38c1f1", frame: { widthMm: 431.664, heightMm: 800, bottomMm: -25 } },
  "dorso-27-fija": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "36484ef9", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "dorso-27-altura": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "559375e5", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "dorso-27-giro": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "0e52a457", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "dorso-27-vesa": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "3df5c5ad", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "dorso-27-capa-barra": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "8af547c2", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "dorso-27-capa-visera": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "a9ce2be5", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "dorso-27-capa-cable": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "6ffeaa3e", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "dorso-27-capa-cable-vesa": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "ff3411df", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "vidrio-27-estandar": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "011635c5" },
  "vidrio-27-nano": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "0e46954b" },
  "frente-32-peana": { width: 1586, height: 1160, widths: [480, 960, 1586], hash: "5dded270", frame: { widthMm: 793.344, heightMm: 580, bottomMm: -25 } },
  "frente-32-peana-barra": { width: 1586, height: 1160, widths: [480, 960, 1586], hash: "c061db38", frame: { widthMm: 793.344, heightMm: 580, bottomMm: -25 } },
  "frente-32-peana-visera": { width: 1586, height: 1160, widths: [480, 960, 1586], hash: "eadecfa5", frame: { widthMm: 793.344, heightMm: 580, bottomMm: -25 } },
  "frente-32-vesa": { width: 1586, height: 1160, widths: [480, 960, 1586], hash: "dbf619dc", frame: { widthMm: 793.344, heightMm: 580, bottomMm: -25 } },
  "frente-32-vesa-barra": { width: 1586, height: 1160, widths: [480, 960, 1586], hash: "e72f255b", frame: { widthMm: 793.344, heightMm: 580, bottomMm: -25 } },
  "frente-32-vesa-visera": { width: 1586, height: 1160, widths: [480, 960, 1586], hash: "886fa85e", frame: { widthMm: 793.344, heightMm: 580, bottomMm: -25 } },
  "frente-32-vertical": { width: 976, height: 1600, widths: [480, 976], hash: "65e629a7", frame: { widthMm: 488.256, heightMm: 800, bottomMm: -25 } },
  "frente-32-vertical-vesa": { width: 976, height: 1600, widths: [480, 976], hash: "57de2e30", frame: { widthMm: 488.256, heightMm: 800, bottomMm: -25 } },
  "dorso-32-fija": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "09acab79", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "dorso-32-altura": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "b27a69a8", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "dorso-32-giro": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "1a9be346", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "dorso-32-vesa": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "967e14c0", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "dorso-32-capa-barra": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "5997356a", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "dorso-32-capa-visera": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "ecb94cb0", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "dorso-32-capa-cable": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "cf6c0fc3", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "dorso-32-capa-cable-vesa": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "31b3b9c6", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "vidrio-32-estandar": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "9a637f08" },
  "vidrio-32-nano": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "9e7848d9" },
  "frente-38-peana": { width: 1970, height: 1160, widths: [480, 960, 1970], hash: "b467364f", frame: { widthMm: 985.344, heightMm: 580, bottomMm: -25 } },
  "frente-38-peana-barra": { width: 1970, height: 1160, widths: [480, 960, 1970], hash: "636cffd8", frame: { widthMm: 985.344, heightMm: 580, bottomMm: -25 } },
  "frente-38-vesa": { width: 1970, height: 1160, widths: [480, 960, 1970], hash: "3a49433a", frame: { widthMm: 985.344, heightMm: 580, bottomMm: -25 } },
  "frente-38-vesa-barra": { width: 1970, height: 1160, widths: [480, 960, 1970], hash: "5d80c4cc", frame: { widthMm: 985.344, heightMm: 580, bottomMm: -25 } },
  "dorso-38-fija": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "d13e5138", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "dorso-38-altura": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "67a3a33e", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "dorso-38-vesa": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "8a4a9d1a", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "dorso-38-capa-barra": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "9499a9da", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "dorso-38-capa-cable": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "275ded0c", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "dorso-38-capa-cable-vesa": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "2b3f40b9", frame: { widthMm: 1200, heightMm: 750, bottomMm: -90 } },
  "vidrio-38-estandar": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "8704af56" },
  "vidrio-38-nano": { width: 2000, height: 1250, widths: [640, 1280, 2000], hash: "fd1e62b5" },
  "hoy-24": { width: 1249, height: 1160, widths: [480, 960, 1249], hash: "87ace1cb", frame: { widthMm: 624.885, heightMm: 580, bottomMm: -25 } },
  "hoy-27": { width: 1391, height: 1160, widths: [480, 960, 1391], hash: "f679df9d", frame: { widthMm: 695.727, heightMm: 580, bottomMm: -25 } },
  "hoy-34": { width: 1789, height: 1160, widths: [480, 960, 1789], hash: "7b9b7b4c", frame: { widthMm: 894.62, heightMm: 580, bottomMm: -25 } },
  "notebook": { width: 784, height: 600, widths: [392, 784], hash: "48b64945", frame: { widthMm: 392, heightMm: 300, bottomMm: -25 } },
} as const satisfies Record<string, RenderFile>;

export type RenderId = keyof typeof RENDERS;

/** Giro del producto, de frente a puertos. */
export const TURN = { count: 28, width: 1440, height: 1080, smallWidth: 720, smallHeight: 540, frame: { widthMm: 980, heightMm: 735, bottomMm: -105.5 }, hash: "12f47bc4" } as const;

/**
 * La cámara va del último cuadro del giro a la toma `puertos`. `zones` dice dónde
 * cae esa toma en cada cuadro, empezando por el del giro: izquierda, arriba y ancho,
 * en fracciones del cuadro.
 */
export const APPROACH = { count: 12, width: 1600, height: 1000, smallWidth: 800, smallHeight: 500, zones: [[0.52186, 0.40565, 0.26104], [0.47242, 0.32998, 0.23981], [0.47143, 0.33143, 0.2381], [0.46883, 0.35112, 0.24938], [0.46524, 0.37647, 0.26738], [0.47727, 0.40455, 0.28409], [0.49249, 0.43243, 0.3003], [0.45455, 0.4028, 0.34965], [0.41152, 0.36214, 0.41152], [0.35922, 0.31845, 0.48544], [0.2931, 0.26667, 0.57471], [0.21769, 0.19592, 0.68027], [0.1371, 0.11613, 0.80645]], hash: "a5d01eda" } as const;

/**
 * El cable entrando en la bahía, como capas sobre `puertos`. `box` es el lugar que
 * ocupan, en fracciones de la toma; los anchos son los de la toma entera.
 */
export const CABLE = { count: 12, box: { left: 0, top: 0.36, width: 0.4483333333333333, height: 0.64 }, width: 2400, smallWidth: 1200, hash: "83ca6cc7" } as const;

/** Dónde pega el sol de la tarde en la pared, para el color del título. */
export const SUN_MASKS = { landscape: "/renders/mascara-sol-1440.6d30eabc.webp", portrait: "/renders/mascara-sol-v-1080.f80dbc94.webp" } as const;

/** El piso al pie de las tomas verticales: prolonga la habitación debajo de la barra de Safari. */
export const FLOOR = { manana: "#212122", mediodia: "#5f564b", tarde: "#120e0e", noche: "#010000" } as const;
