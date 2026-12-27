/** «¿Qué computadora tenés?»: la lista, el cable, la carga y la respuesta. */
export const computers = {
  groups: { mac: "Mac", pc: "PC", other: "Otra" },

  list: {
    "mac-m5-m6": {
      label: "Mac con M5 o M6",
      detail: "Todas sus versiones, y también M4 Pro y M4 Max. No incluye la iMac de dos puertos.",
    },
    "mac-m3-m4": {
      label: "Mac con M3 o M4",
      detail: "También M2 Pro, M2 Max, M3 Pro y M3 Max.",
    },
    "mac-m1-m2": {
      label: "Mac con M1 o M2",
      detail: "M1 en todas sus versiones, y M2 sin Pro ni Max.",
    },
    "pc-rtx-50": {
      label: "PC con GeForce RTX 50",
      detail: "De escritorio, por DisplayPort 2.1.",
    },
    "pc-rtx-30-40": {
      label: "PC con GeForce RTX 30 o 40",
      detail: "De escritorio, por DisplayPort 1.4.",
    },
    "pc-radeon-9000": {
      label: "PC con Radeon RX 9000",
      detail: "De escritorio, por DisplayPort 2.1.",
    },
    "pc-thunderbolt-5": {
      label: "Notebook con Thunderbolt 5",
      detail: "Con Windows. El puerto lleva un rayo y un 5 en la ficha del equipo.",
    },
    "pc-thunderbolt-4": {
      label: "Notebook con Thunderbolt 4 o USB4",
      detail: "Con Windows.",
    },
    "hdmi-only": {
      label: "Mi equipo solo tiene HDMI",
      detail: "Sin Thunderbolt ni DisplayPort.",
    },
    other: {
      label: "No la encuentro en la lista",
      detail: "Otra placa de video, una Mac con Intel o un equipo más antiguo.",
    },
  },

  /** Las páginas de los fabricantes que respaldan cada respuesta. */
  sources: {
    macBookProM6: "Apple, MacBook Pro con M6",
    macBookProM4: "Apple, MacBook Pro con M4 y M4 Pro",
    macBookProM3: "Apple, MacBook Pro con M3",
    macBookProM2: "Apple, MacBook Pro con M2 Pro o M3 Pro",
    macBookAirM1: "Apple, MacBook Air con M1",
    macBookAirM2: "Apple, MacBook Air con M2",
    thunderbolt5: "Intel, informe técnico de Thunderbolt 5",
    geForce: "NVIDIA, comparación de GeForce",
    radeon: "AMD, presentación de la serie RX 9000",
  },

  cable: {
    thunderbolt: "Cable Thunderbolt 5, puerto\u00a01. Viene en la caja.",
    displayport: "Cable DisplayPort, puerto\u00a03. Viene en la caja.",
  },

  charge: {
    displayport:
      "DisplayPort lleva solo la imagen. Para usar los USB\u2011C del monitor, conectá también el puerto\u00a01 a la PC.",
    slow: (chargerW: number, chargeW: number) =>
      `Una MacBook Pro de 16″ trae un cargador de ${chargerW}\u00a0W: con ${chargeW}\u00a0W carga, pero más despacio si le exigís.`,
  },

  mode: (horizontalPx: number, verticalPx: number, hz: number) =>
    `${horizontalPx}\u00a0× ${verticalPx} a ${hz}\u00a0Hz`,

  /** Funciona. Si no llega a la frecuencia del panel, dice a cuál. */
  confirmed: {
    full: "Es el máximo del panel.",
    partial: (panelHz: number, maker: string, hz: number) =>
      `El panel llega a ${panelHz}\u00a0Hz, pero lo que publica ${maker} no los cubre a esta resolución. Contá con ${hz}.`,
  },

  /** No hay un dato publicado, o el que hay no alcanza. */
  unconfirmed: {
    headline: "No te lo podemos confirmar",
    noData: (mode: string) =>
      `Buscá en la ficha de tu equipo si admite un monitor de ${mode} por Thunderbolt, USB\u2011C o DisplayPort. Si no lo dice, no compres el monitor todavía.`,
    notCovered: (maker: string, mode: string) =>
      `Lo que publica ${maker} no alcanza a cubrir ${mode}. Puede funcionar: buscá ese dato en la ficha de tu modelo exacto antes de comprar.`,
    unspecified6K: (maker: string, mode: string) =>
      `${maker} dice «6K» sin aclarar cuántos píxeles, y este panel tiene más que otros 6K. Puede funcionar: buscá en la ficha de tu modelo exacto si admite ${mode} antes de comprar.`,
  },

  hdmi: {
    headline: (model: string) => `El ${model} no tiene entrada HDMI`,
    explanation:
      "Se conecta por Thunderbolt, USB\u2011C o DisplayPort. No recomendamos un adaptador: no podemos garantizar que llegue a la resolución del panel.",
  },
} as const;
