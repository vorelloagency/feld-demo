/** `/proforma`. Los campos y la entrega se escriben en `compra.ts`; los rótulos de la hoja, en `dominio/compra.ts`. */
export const proforma = {
  title: "Proforma",
  description: "El detalle, el total y las condiciones de un pedido Feld en una hoja A4, para descargar o imprimir.",
  intro: "Para aprobar la compra antes de que llegue la factura. Es una demostración, sin validez comercial.",
  optional: "Son opcionales. Aparecen en la hoja y no salen del navegador.",
  download: "Descargar PDF",
  print: "Imprimir",
  withoutBuyer: "Salió sin comprador. Para incluirlo, completá los cuatro datos.",
  buyerPending: "Sale en el documento con los cuatro datos completos y sin errores.",
  back: "Volver a la configuración",

  empty: {
    title: "Esta proforma no tiene monitores",
    body: "El enlace está incompleto o trae un modelo que no existe. Configurá el tuyo y pedí la proforma desde ahí.",
    action: "Configurar un monitor",
  },
} as const;
