/**
 * Estado del encabezado. Se escribe como atributo en <html> para que el scroll
 * no pase por React; el CSS de `SiteHeader` hace el resto.
 */
type HeaderTone = "dark" | "light";

const root = () => document.documentElement;

/** Tinta del encabezado cuando está encima de una imagen. */
export function setHeaderTone(tone: HeaderTone) {
  if (root().dataset.headerTone !== tone) root().dataset.headerTone = tone;
}

/** Con fondo propio: hace falta cuando ya no hay una escena detrás. */
export function setHeaderSolid(solid: boolean) {
  root().toggleAttribute("data-header-solid", solid);
}

/** Se esconde al bajar y vuelve al subir. Devuelve la función para dejar de escuchar. */
export function watchScrollDirection(): () => void {
  let last = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    if (Math.abs(y - last) < 6) return;
    root().toggleAttribute("data-header-hidden", y > last && y > 80);
    last = y;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    window.removeEventListener("scroll", onScroll);
    root().removeAttribute("data-header-hidden");
  };
}
