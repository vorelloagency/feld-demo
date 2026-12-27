import { inSentence, list, monitors } from "./frases";

export const configure = {
  title: "Configurar",
  description:
    "Elegí modelo, vidrio, soporte y accesorios de tu monitor Feld, con el precio a la vista. Comprobá si va con tu computadora y si entra en tu mesa.",

  stage: {
    legend: "Vista",
    views: { frente: "Frente", dorso: "Dorso", vidrio: "Vidrio", mesa: "Tu mesa" },
    caption: {
      standard: "La misma ventana reflejada en vidrio estándar.",
      nano: "La misma ventana, con vidrio nano-texturizado.",
    },
    alt: {
      frente: "visto de frente",
      dorso: "visto desde atrás",
      stand: (name: string) => `con ${inSentence(name)}`,
      noStand: "con montaje VESA y sin peana",
      product: (model: string, angle: string, support: string, extras: readonly string[]) =>
        `${model} ${angle}, ${support}.${extras.length > 0 ? ` Lleva ${list(extras)}.` : ""}`,
      glass: {
        standard: (model: string) => `Esquina del ${model}: el vidrio estándar refleja una ventana con nitidez.`,
        nano: (model: string) =>
          `Esquina del ${model}: el vidrio nano-texturizado dispersa la luz de la ventana y no se distingue el reflejo.`,
      },
    },
  },

  options: {
    model: "Modelo",
    glass: "Vidrio",
    stand: "Soporte",
    accessories: "Accesorios",
    facts: {
      size: "Medidas sin peana",
      weight: "Peso sin peana",
      resolution: "Resolución",
      density: "Píxeles por pulgada",
    },
    adjustments: (items: readonly string[]) => `Regulaciones: ${list(items)}.`,
    extra: (price: string) => `+\u00a0${price}`,
    /** Un montaje no viene «incluido»: es la peana que no se paga. */
    noCost: (optionId: string) => (optionId === "vesa" ? "Sin cargo" : "Incluido"),
  },

  summary: {
    title: "Tu pedido",
    quantity: "Cantidad",
    quantityHint: (units: number, percent: string) => `Desde ${units} monitores, ${percent}\u00a0% menos.`,
    fewer: "Un monitor menos",
    more: "Un monitor más",
    monitors,
    subtotal: (quantity: number, unitPrice: string) => `${monitors(quantity)} de ${unitPrice}`,
    discount: (percent: string) => `Descuento por cantidad, ${percent}\u00a0%`,
    shipping: "Envío",
    shippingNote: "Se calcula en el carrito",
    total: "Total sin impuestos",
    conditions: "Ver todas las condiciones de compra",
    company: "¿Lo compra tu empresa?",
    proforma: "Ver la proforma",
    add: "Agregar al carrito",
    /** Cuando se llega desde «Cambiar», en el carrito. */
    save: "Guardar los cambios",
    note: (quantity: number) => (quantity === 1 ? "sin impuestos" : `por ${monitors(quantity)}, sin impuestos`),
  },

  approval: {
    order: (quantity: number, model: string, options: readonly string[], total: string) =>
      `${monitors(quantity)} ${model} con ${list(options)}. ${total}, con envío y sin impuestos.`,
    notice: "Te pidieron que apruebes esta compra",
    changed: "Cambiaste el pedido original",
    original: (order: string) => `Te habían pedido: ${order}`,
    restore: "Volver al pedido original",
    dialog: "Enviar a quien aprueba",
    link: "Enlace del pedido",
    linkHint: "Lleva la configuración y la cantidad. No incluye ningún dato personal.",
    copy: "Copiar el enlace",
    copied: "Enlace copiado.",
    copyFailed: "No se pudo copiar. Seleccioná el enlace y copialo a mano.",
    email: "Escribir el correo",
    emailHint: "Se abre en tu programa de correo, ya redactado. Lo mandás vos.",
  },
} as const;
