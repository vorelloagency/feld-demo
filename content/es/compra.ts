import { inSentence, list, monitors, startSentence } from "./frases";

/** El carrito y los dos pasos que siguen. */
export const purchase = {
  cart: {
    title: "Carrito",
    status: (count: number, total: string) =>
      count === 0 ? "El carrito está vacío." : `${monitors(count)} en el carrito. Total: ${total}.`,
    empty: "Todavía no agregaste ningún monitor.",
    configure: "Configurar un monitor",
    next: "Continuar",
    demo: "Esto es una demostración: no se cobra ni se envía nada.",
  },

  line: {
    /** `top` es lo que va sobre el canto superior, si hay algo: la barra de luz o la visera. */
    alt: (model: string, hasStand: boolean, top?: string) =>
      `${model} de frente, ${hasStand ? "con peana" : "sin peana"}${top ? ` y con ${inSentence(top)}` : ""}.`,
    options: (names: readonly string[]) => `${startSentence(list(names))}.`,
    edit: "Cambiar",
    editModel: (model: string) => `Cambiar ${model}`,
    remove: "Quitar",
    removeModel: (model: string) => `Quitar ${model}`,
    quantity: (model: string) => `Cantidad de ${model}`,
    fewer: (model: string) => `Un ${model} menos`,
    more: (model: string) => `Un ${model} más`,
    limit: (max: number) => `Son ${max} como máximo por configuración.`,
  },

  delivery: {
    legend: "Entrega",
    shipping: "Envío a domicilio",
    pickup: "Retiro en el estudio",
    /** `dispatch` es el plazo: «Sale en 3 a 5 días hábiles». */
    note: {
      shipping: (dispatch: string) => `${dispatch}.`,
      pickup: (dispatch: string) => `${dispatch}. Te avisamos por correo.`,
    },
  },

  totals: {
    subtotal: "Subtotal",
    discount: "Descuento por cantidad",
    discountRule: (percent: string, minUnits: number) => `${percent}\u00a0% desde ${monitors(minUnits)}`,
    shipping: "Envío",
    untilFree: (amount: string) => `Faltan ${amount} para que sea sin cargo`,
    total: "Total",
    taxes: "Los impuestos se agregan en la factura.",
  },

  details: {
    title: "Tus datos",
    back: "Volver al carrito",
    privacy: "Completá todos los campos. Lo que escribas acá no sale de este navegador.",
    fullName: "Nombre y apellido",
    email: "Correo",
    cityCountry: "Ciudad y país",
    cityCountryHint: "El destino del envío",
    company: "Es una compra de empresa",
    companyNote: "Incluye factura a su nombre y proforma.",
    recap: {
      shipping: (count: number) => `${monitors(count)} con envío a domicilio, sin impuestos.`,
      pickup: (count: number) => `${monitors(count)} con retiro en el estudio, sin impuestos.`,
    },
    confirm: "Confirmar el pedido de prueba",
  },

  /** Los usa también la proforma. */
  billing: {
    legend: "Datos para la factura",
    legalName: "Razón social",
    legalNameHint: "El nombre legal completo",
    taxId: "Identificación fiscal",
    taxIdHint: "CUIT, RUT, NIT, RFC o VAT",
    country: "País",
    contactEmail: "Correo de facturación",
  },

  done: {
    title: "Confirmación",
    heading: "Listo, hasta acá llega la demostración.",
    body: "No se cobró nada. Tus datos y el pedido no se guardaron en ningún servidor.",
    code: "Código",
    total: "Total",
    beforeTax: "sin impuestos",
    next: "En una compra real, seguiría así",
    email: "Correo",
    emailNote: (email: string) => `La confirmación llega a ${email}, con el código.`,
    dispatch: { shipping: "Despacho", pickup: "Retiro" },
    dispatchNote: {
      shipping: (dispatch: string, destination: string) => `${dispatch}. Destino: ${destination}.`,
      pickup: (dispatch: string) => `${dispatch}, en el estudio.`,
    },
    invoice: "Factura",
    invoiceNote: (name: string) => `A nombre de ${name}, con los impuestos de tu país.`,
    proforma: "Ver la proforma",
    close: "Cerrar",
  },
} as const;
