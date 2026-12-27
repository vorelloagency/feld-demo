import type { Proforma } from "@/lib/domain/proforma";
import { getProformaFileName, renderProformaPdf } from "@/lib/domain/proforma-pdf";

/** Arma el PDF en el navegador y lo descarga. Ningún dato pasa por un servidor. */
export function downloadProforma(proforma: Proforma) {
  // Safari en iOS abre los PDF encima de la página; como archivo genérico, ofrece guardarlo.
  const isIos = CSS.supports("-webkit-touch-callout", "none");
  const type = isIos ? "application/octet-stream" : "application/pdf";
  const url = URL.createObjectURL(new Blob([renderProformaPdf(proforma)], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = getProformaFileName(proforma);
  link.click();
  // iOS pregunta antes de guardar: hasta que la persona responda, el archivo tiene que seguir ahí.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
