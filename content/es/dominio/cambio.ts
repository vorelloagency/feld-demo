/** De qué densidad a cuál se pasa, cuánto cambia en porcentaje y cuánto ancho se gana o se pierde. */
interface Change {
  from: number;
  to: number;
  changePct: number;
  width: string;
}

/**
 * «¿Conviene cambiar el que tengo?»
 *
 * Del monitor actual solo se conocen el tamaño y la resolución: del resto no se afirma nada.
 */
export const upgrade = {
  currentMonitors: {
    "24-1080p": "24″ Full HD",
    "27-1440p": "27″ QHD",
    "27-4k": "27″ 4K",
    "34-uwqhd": "34″ ultrapanorámico",
  },

  /** Conviene: es igual de ancho y tiene exactamente cuatro veces más píxeles. */
  fourTimes: ({ from, to }: Change) => ({
    headline: "Conviene: el mismo tamaño con el doble de definición",
    detail: `Pasás de ${from} a ${to} píxeles por pulgada: son exactamente cuatro veces más píxeles en el mismo tamaño. Todo ocupa lo mismo y se ve con el doble de definición en cada dirección.`,
  }),

  /** Conviene: se ve bastante más nítido. */
  sharper: ({ from, to, changePct, width }: Change) => ({
    headline:
      changePct > 100 ? "Conviene: más del doble de definición" : "Conviene: más definición y más ancho",
    detail: `Pasás de ${from} a ${to} píxeles por pulgada y ganás ${width} de ancho.`,
  }),

  /** Depende: es más nítido, pero más angosto. */
  narrower: ({ from, to, width }: Change) => ({
    headline: "Depende de cuánto uses el ancho",
    detail: `Pasás de ${from} a ${to} píxeles por pulgada, pero perdés ${width} de ancho. Si trabajás con ventanas lado a lado, lo vas a notar.`,
  }),

  /** Depende: es igual de ancho y algo más nítido. */
  sameWidth: ({ from, to }: Change) => ({
    headline: "Depende de cómo ves hoy la letra chica",
    detail: `El tamaño es el mismo y pasás de ${from} a ${to} píxeles por pulgada: la letra chica se ve más nítida. Si hoy el texto te alcanza, queda por comparar el color y la conexión.`,
  }),

  /** Depende: es más ancho y algo más nítido. */
  wider: ({ from, to, width }: Change) => ({
    headline: "Depende de si hoy te falta lugar",
    detail: `Ganás ${width} de ancho y pasás de ${from} a ${to} píxeles por pulgada. Si hoy el tamaño y el texto te alcanzan, queda por comparar el color y la conexión.`,
  }),

  /** No conviene: es más ancho, pero menos nítido. */
  lessSharp: ({ from, to, width }: Change) => ({
    headline: "No conviene: ganás ancho, pero perdés nitidez",
    detail: `Bajás de ${from} a ${to} píxeles por pulgada. A cambio ganás ${width} de ancho: tiene sentido solo si lo que te falta es lugar.`,
  }),
} as const;
