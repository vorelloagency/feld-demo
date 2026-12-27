/** El pedido que hay que aprobar. */
interface Order {
  quantity: number;
  model: string;
  /** Vidrio, soporte y accesorios. */
  options: readonly string[];
  total: string;
  hasDiscount: boolean;
  url: string;
}

/** Condiciones, plazos, errores de los formularios, correo para aprobar y proforma. */
export const purchase = {
  /** `standard` y `nano` son los días que tarda cada vidrio: «3 a 5». */
  conditions: (standard: string, nano: string) => ({
    garantia: {
      title: "Garantía",
      summary: "3 años sobre el monitor completo, panel incluido.",
      detail: "Si falla, te mandamos el reemplazo antes de que devuelvas el tuyo.",
    },
    pixeles: {
      title: "Píxeles",
      summary: "Con un solo píxel siempre encendido te cambiamos el monitor. Apagados, a partir de tres.",
      detail:
        "Vale durante toda la garantía. El límite es distinto porque un píxel siempre encendido se ve más que uno apagado.",
    },
    devolucion: {
      title: "Devolución",
      summary: "30 días corridos desde que lo recibís, aunque ya lo hayas usado. Tiene que volver en su caja.",
      detail: "El retiro lo pagamos nosotros.",
    },
    despacho: {
      title: "Despacho",
      summary: `${standard} días hábiles; con vidrio nano-texturizado, ${nano}.`,
      detail: "Ese vidrio se hace a pedido: por eso tarda más.",
    },
    impuestos: {
      title: "Impuestos",
      summary: "Los precios no incluyen impuestos.",
      detail: "Los de tu país se agregan en la factura y dependen de dónde la pedís.",
    },
  }),

  dispatch: {
    days: (min: number, max: number) => `${min}\u00a0a\u00a0${max}`,
    shipping: (days: string) => `Sale en ${days} días hábiles`,
    pickup: (days: string) => `Listo en ${days} días hábiles`,
    /** Un pedido con los dos vidrios. `estimate` es una de las dos frases de arriba. */
    mixed: (estimate: string, nanoDays: string) => `${estimate}; con vidrio nano-texturizado, en ${nanoDays}`,
    nanoReason: "El vidrio nano-texturizado se hace a pedido.",
  },

  /** Lo que se lee debajo de cada campo cuando falta un dato o hay que corregirlo. */
  errors: {
    fullName: "Falta tu nombre. Escribí nombre y apellido.",
    email: {
      missing: "Falta el correo. Escribilo completo, como nombre@empresa.com.",
      invalid: "Revisá el correo. Tiene que ser como nombre@empresa.com, sin espacios.",
    },
    deliveryMode: "Falta la entrega. Elegí si te lo enviamos o si lo retirás en el estudio.",
    cityCountry: "Falta el destino del envío. Escribí ciudad y país, por ejemplo: Rosario, Argentina.",
    legalName: "Falta la razón social. Escribila como figura en tu inscripción fiscal.",
    taxId: {
      missing: "Falta la identificación fiscal. Es el CUIT, RUT, NIT, RFC o VAT de tu empresa.",
      invalid:
        "Revisá la identificación fiscal: entre 6 y 20 caracteres, con 5 cifras como mínimo. Se aceptan letras, puntos, guiones, barras y espacios.",
    },
    country: "Falta el país. Escribí desde dónde pedís la factura.",
    tooLong: (max: number) => `Tiene más de ${max} caracteres. Revisá si se pegó algo de más.`,
  },

  /** Lo manda la persona desde su correo, así que está escrito en su nombre. */
  approvalEmail: ({ quantity, model, options, total, hasDiscount, url }: Order) => {
    const monitors = `${quantity} ${quantity === 1 ? "monitor" : "monitores"} ${model}`;
    const included = hasDiscount ? "descuento por cantidad y envío incluidos" : "envío incluido";

    return {
      subject: `Para aprobar: ${monitors}`,
      body: [
        "Hola:",
        "",
        `Necesito tu aprobación para comprar ${monitors}. El total es ${total}, con ${included}; los impuestos van aparte.`,
        "",
        "Configuración:",
        ...options.map((name) => `- ${name}`),
        "",
        "Acá está el detalle, con el precio de cada opción:",
        url,
        "",
        "Si te parece bien, respondé este correo y hago el pedido.",
      ],
    };
  },

  proforma: {
    /** Los rótulos de la hoja. */
    sheet: {
      title: "Factura proforma",
      number: "Número",
      issuedOn: "Emitida",
      validUntil: "Válida hasta",
      dispatch: "Despacho",
      seller: "Vendedor",
      buyer: "Comprador",
      description: "Descripción",
      quantity: "Cantidad",
      unitPrice: "Precio unitario",
      amount: "Importe",
    },
    page: (page: number, total: number) => `Página ${page} de ${total}`,
    seller: "Feld, marca conceptual de Vorello",
    taxId: (taxId: string) => `Identificación fiscal: ${taxId}`,
    monitor: (model: string) => `Monitor ${model}`,
    totals: {
      subtotal: "Subtotal",
      discount: "Descuento por cantidad",
      shipping: "Envío",
      total: "Total",
    },
    pickup: (dispatch: string) => `Retiro en el estudio. ${dispatch}`,
    notes: {
      prices: "Precios en dólares estadounidenses, sin impuestos. Los de tu país se agregan en la factura.",
      demo: "Feld es una marca conceptual de Vorello. Este documento no tiene validez comercial.",
    },
    fileName: (number: string) => `Proforma-Feld-${number}.pdf`,
  },
} as const;
