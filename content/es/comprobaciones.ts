import { inSentence, list } from "./frases";

export const checks = {
  computer: {
    title: "¿Qué computadora tenés?",
    label: "Tu computadora",
    hint: "Según cuál sea, cambian la frecuencia, el cable y la carga.",
    empty: "Elegila de la lista",
    cable: "Cable",
    charge: "Carga",
    upToWatts: (watts: number) => `Hasta ${watts}\u00a0W, por el mismo cable.`,
    image: "Imagen",
    signal: {
      "sin comprimir": "Sin comprimir.",
      "comprimida con DSC": "Comprimida con DSC, sin diferencia a la vista.",
    },
    sources: "Según",
    newTab: "(se abre en otra pestaña)",
  },
  desk: {
    title: "¿Entra en tu mesa?",
    width: "Ancho de tu mesa, en centímetros",
    laptop: "Con la notebook al lado",
    laptopWidth: (width: string) => `Calculada con una de 14″, de ${width} de ancho.`,
    vertical: "En vertical",
    verticalWidth: (vertical: string, horizontal: string) =>
      `Ocupa ${vertical} de ancho en lugar de ${horizontal}.`,
    armMustRotate: "Comprobá que tu brazo permita girarlo.",
    standDoesNotRotate:
      "La peana que elegiste no gira. Hace falta la peana con giro o un brazo VESA.",
    changeStand: (extra: string) => `Cambiar a la peana con giro, +\u00a0${extra}`,
    freeSide: "Libre a cada lado",
    missing: "Falta",
    screenToEdge: "De la pantalla al borde de la mesa",
    viewingDistance: "Distancia para mirarlo cómodo",
    about: (measure: string) => `unos ${measure}`,
    range: (min: number, max: string) => `${min} a ${max}`,
    armNotShown: "El brazo no aparece en la imagen.",
    accessoryNotShown: (accessory: string) => `En vertical, la imagen no muestra la ${inSentence(accessory)}.`,
  },
  stage: {
    vertical: "en vertical",
    stand: "peana",
    arm: "montaje VESA",
    laptop: "una notebook",
    free: (side: string) => `quedan ${side} libres a cada lado`,
    missing: (missing: string) => `faltan ${missing} de mesa`,
    /** Lo que dice la imagen a quien no la ve. */
    describe: (monitor: string, parts: readonly string[], desk: string, result: string) =>
      `${monitor} con ${list(parts)} sobre una mesa de ${desk}: ${result}.`,
  },
  conditions: {
    title: "Condiciones de compra",
    notice: "Feld es una marca conceptual: estas condiciones muestran cómo las escribiría.",
  },
} as const;
