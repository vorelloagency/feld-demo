"use client";

import { useEffect } from "react";

const LONGEST_WAIT_MS = 500;

/** El lugar de un elemento en la ventana, o nada si no se ve. */
function getVisibleBox(element: Element) {
  const box = element.getBoundingClientRect();
  const isVisible = box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth;
  return isVisible ? box : null;
}

/** Las tomas que pueden viajar (`TravelingShot`) y se ven en este momento. */
function getVisibleShots() {
  const shots = new Map<string, { element: HTMLElement; box: DOMRect }>();
  for (const element of document.querySelectorAll<HTMLElement>("[data-shot]")) {
    const box = getVisibleBox(element);
    if (box) shots.set(element.dataset.shot!, { element, box });
  }
  return shots;
}

function travel(shot: HTMLElement, from: DOMRect, to: DOMRect) {
  const style = getComputedStyle(document.documentElement);
  const start = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`;
  const above = { transformOrigin: "0 0", zIndex: 1 };
  shot.animate(
    [
      { ...above, transform: start },
      { ...above, transform: "none" },
    ],
    {
      duration: parseFloat(style.getPropertyValue("--travel-ms")),
      easing: style.getPropertyValue("--travel-ease"),
    }
  );
}

/** Todo lo que no contiene a la toma. El menú no: es el mismo en las dos páginas. */
function fadeInRest(shot: HTMLElement) {
  for (let node: Element = shot; node !== document.body; node = node.parentElement!) {
    for (const sibling of node.parentElement!.children) {
      if (sibling === node || sibling.tagName === "HEADER" || !getVisibleBox(sibling)) continue;
      sibling.animate([{ opacity: 0, offset: 0 }], { duration: 200 });
    }
  }
}

/**
 * El viaje del monitor con «Atrás» y «Adelante». Ahí React cambia la página de
 * inmediato y sin `ViewTransition`, para que el navegador devuelva el scroll a su
 * lugar. Por eso se mueve después del cambio: la toma que está en las dos páginas
 * sale de donde se la veía y va a donde está ahora.
 */
export function ReturnTrip() {
  useEffect(() => {
    let frame = 0;

    function onPopState({ hasUAVisualTransition, timeStamp }: PopStateEvent) {
      cancelAnimationFrame(frame);
      // Al deslizar para volver, el navegador ya mostró su propia animación.
      if (hasUAVisualTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const before = getVisibleShots();
      if (before.size === 0) return;

      // Safari devuelve el scroll uno o dos cuadros más tarde: hasta entonces la toma no está a la vista.
      const lookForShot = (now: number) => {
        for (const [id, { element, box }] of getVisibleShots()) {
          const from = before.get(id);
          if (!from || from.element === element) continue;
          travel(element, from.box, box);
          fadeInRest(element);
          return;
        }
        if (now - timeStamp < LONGEST_WAIT_MS) frame = requestAnimationFrame(lookForShot);
      };
      frame = requestAnimationFrame(lookForShot);
    }

    // En captura: hay que medir antes de que el router cambie la página.
    window.addEventListener("popstate", onPopState, { capture: true });
    return () => {
      window.removeEventListener("popstate", onPopState, { capture: true });
      cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
