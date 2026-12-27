import type { ScrollTrigger } from "./register";

/**
 * Si el teclado llega a algo que todavía no se ve, lleva la página hasta el
 * momento en que aparece. `at` es la fracción del recorrido (0 a 1); `shown`, lo que
 * dice si ya se ve, cuando no es el mismo elemento.
 */
export function scrollToFocus(element: HTMLElement, trigger: ScrollTrigger, at: number, shown = element) {
  const onFocusIn = () => {
    if (Number(getComputedStyle(shown).opacity) > 0.9) return;
    // Después del desplazamiento que hace el navegador al enfocar.
    requestAnimationFrame(() =>
      window.scrollTo({ top: trigger.start + (trigger.end - trigger.start) * at, behavior: "instant" })
    );
  };
  element.addEventListener("focusin", onFocusIn);
  return () => element.removeEventListener("focusin", onFocusIn);
}
