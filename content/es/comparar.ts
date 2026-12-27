export const compare = {
  meta: {
    title: "Comparar",
    description:
      "Los tres monitores Feld a la misma escala, al lado del que usás hoy: medidas, nitidez, precio y para quién no es cada uno.",
  },
  title: "¿Cuál te conviene?",
  today: {
    legend: "El monitor que usás hoy",
    none: "Ninguno",
    name: (label: string) => `Tu ${label}`,
    note: "Lo dibujamos con un marco corriente: el ancho del tuyo puede variar un poco.",
    alt: {
      "hoy-24": "Monitor corriente de 24 pulgadas, de frente.",
      "hoy-27": "Monitor corriente de 27 pulgadas, de frente.",
      "hoy-34": "Monitor ultrapanorámico corriente de 34 pulgadas, de frente.",
    },
  },
  scale: {
    withToday: "Los cuatro, a la misma escala",
    alone: "Los tres, a la misma escala",
    density: (ppi: number) => `${ppi} píxeles por pulgada`,
  },
  model: {
    alt: (name: string) => `${name} con peana, de frente.`,
    beforeTax: "sin impuestos",
    bestFor: "Para quién es",
    notFor: "Para quién no es",
    configure: (name: string) => `Configurar ${name}`,
  },
  announce: {
    withToday: (label: string) => `Comparado con tu ${label}.`,
    alone: "Sin comparar con otro monitor. Se muestra para quién es cada uno.",
  },
  letter: {
    title: "Una letra de 4\u00a0mm, vista de cerca",
    body: "Es la misma letra, dibujada con los píxeles que cada pantalla tiene en esos 4\u00a0mm y ampliada igual en todas.",
    alt: (name: string, rows: number) => `${name}: letra «a» dibujada con ${rows} píxeles de alto.`,
    note: "Es una simulación: la cantidad de píxeles es la de cada pantalla, pero los bordes los suaviza tu navegador, y cada sistema operativo lo hace a su manera.",
  },
  table: {
    title: "En números",
    caption: "Especificaciones de los tres monitores Feld",
    showShared: "Mostrar también lo que comparten",
    shared: {
      group: "En los tres",
      bezel: "Marco",
      bezelValue: (width: string) => `${width} en los cuatro lados`,
      glass: "Vidrio",
      box: "En la caja",
      accessories: "Accesorios",
      extra: (name: string, price: string) => `${name}, ${price} más`,
      warranty: "Garantía",
    },
  },
  closing: {
    body: "Quedan dos cosas por comprobar: si tu computadora llega a la resolución y si el monitor entra en tu mesa.",
    computer: "Comprobar tu computadora",
    desk: "Probar en tu mesa",
  },
} as const;
