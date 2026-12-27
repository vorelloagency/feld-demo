/** «¿Entra en tu mesa?»: si entra, dónde queda la pantalla y desde dónde mirarla. */
export const desk = {
  /** `side` es lo que queda libre a cada lado; `missing`, lo que le falta a la mesa. */
  fit: {
    holgado: (side: string) => `Entra cómodo: quedan ${side} a cada lado`,
    justo: (side: string) => `Entra justo: quedan ${side} a cada lado`,
    excede: (missing: string) => `No entra: faltan ${missing} de mesa`,
  },
  fitsWithoutLaptop: "Sin la notebook al lado, entra.",

  screen: {
    stand: (deskDepth: string, toEdge: string) =>
      `En una mesa de ${deskDepth} de profundidad, con la base contra la pared, la pantalla queda a ${toEdge} del borde.`,
    arm: (deskDepth: string, toEdge: string) =>
      `En una mesa de ${deskDepth} de profundidad, un brazo deja la pantalla a unos ${toEdge} del borde, según cuál uses.`,
  },

  /** De `min` a `max` se ve bien. `missing` es lo que hay que alejarse del borde para llegar. */
  viewing: {
    atEdge: (min: number, max: string) =>
      `Conviene mirarla a una distancia de ${min} a ${max}: desde el borde de la mesa ya se ve bien.`,
    farther: (min: number, max: string, missing: string) =>
      `Conviene mirarla a una distancia de ${min} a ${max}: dejá al menos ${missing} entre el borde y tus ojos.`,
  },

  noPortraitOnArm: (model: string, height: string) =>
    `El ${model} no está pensado para usarse en vertical: de pie mediría ${height} de alto.`,
} as const;
