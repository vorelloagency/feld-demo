/**
 * En iOS el teclado corre la página que está detrás de un diálogo. Al cerrarlo, la
 * devuelve a donde estaba. Escucha el evento a mano porque React no conecta
 * `onBeforeToggle` en un diálogo que vino armado del servidor.
 */
export function keepPagePlace(dialog: HTMLDialogElement) {
  let place = { page: "", top: 0 };

  function onBeforeToggle({ newState }: ToggleEvent) {
    const page = window.location.pathname;
    if (newState === "open") place = { page, top: window.scrollY };
    else if (page === place.page && window.matchMedia("(hover: none)").matches) {
      window.scrollTo({ top: place.top, behavior: "instant" });
    }
  }

  dialog.addEventListener("beforetoggle", onBeforeToggle);
  return () => dialog.removeEventListener("beforetoggle", onBeforeToggle);
}
