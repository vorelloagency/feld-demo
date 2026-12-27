import { ScrollTrigger } from "./register";

/**
 * El `onUpdate` de una línea de tiempo atada al scroll no alcanza: cuando recalcula
 * (al recargar a mitad de la página), ScrollTrigger la deja en su lugar sin avisar.
 */
export function onTimelineRefresh(update: () => void) {
  ScrollTrigger.addEventListener("refresh", update);
  return () => ScrollTrigger.removeEventListener("refresh", update);
}
