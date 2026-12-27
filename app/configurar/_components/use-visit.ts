import { useCallback, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

/**
 * Safari corta a los 100 cambios de dirección en 10 segundos, y Next hace dos por
 * cambio: con una flecha apretada se llega.
 */
const WRITE_INTERVAL_MS = 250;

/** Como la devuelve `useSearchParams`, sin importar con qué codificación se escribió. */
const readSearch = (path: string) => new URLSearchParams(path.split("?")[1]).toString();

interface Address {
  /** La última que devolvió Next. */
  current: string;
  /** Las que escribió la página y Next todavía no devolvió. */
  written: readonly string[];
  visit: number;
}

/**
 * Lo elegido vive en la dirección. `visit` cambia cuando llega otra de afuera (un
 * enlace, «atrás», «adelante») y no cuando la escribe la propia página.
 *
 * El servidor no puede avisarlo: si un enlace lleva a la misma dirección con la que
 * se entró, Next reutiliza la página que ya tiene.
 */
export function useVisit() {
  const search = useSearchParams().toString();
  const [address, setAddress] = useState<Address>({ current: search, written: [], visit: 0 });
  const lastWrite = useRef(0);

  if (search !== address.current) {
    const own = address.written.indexOf(search);
    setAddress({
      current: search,
      written: own === -1 ? [] : address.written.slice(own + 1),
      visit: own === -1 ? address.visit + 1 : address.visit,
    });
  }

  /**
   * Escribe la dirección sin navegar y devuelve cómo cancelarlo. Escribirla con un
   * enlace ya tocado cancela esa navegación: por eso va en una microtarea, antes del
   * próximo clic, y solo espera si hubo otro cambio recién.
   */
  const writeAddress = useCallback((path: string) => {
    let isCancelled = false;
    const write = () => {
      const next = readSearch(path);
      if (isCancelled || next === readSearch(window.location.search)) return;
      lastWrite.current = Date.now();
      setAddress((previous) => ({ ...previous, written: [...previous.written, next] }));
      window.history.replaceState(null, "", path + window.location.hash);
    };
    const wait = lastWrite.current + WRITE_INTERVAL_MS - Date.now();
    if (wait > 0) setTimeout(write, wait);
    else queueMicrotask(write);
    return () => {
      isCancelled = true;
    };
  }, [setAddress]);

  return { visit: address.visit, writeAddress };
}
