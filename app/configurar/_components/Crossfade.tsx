import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import s from "./stage.module.css";

const FADE_MS = 220;

interface CrossfadeProps {
  /** Identifica lo que se muestra: hay fundido solo cuando cambia. */
  id: string;
  children: ReactNode;
}

/**
 * Pasa de un contenido a otro cuando las imágenes del nuevo ya están listas para
 * dibujarse. Hasta ese momento se sigue viendo el anterior, así que nunca queda
 * un hueco. Si cambia varias veces seguidas, manda el último.
 */
export function Crossfade({ id, children }: CrossfadeProps) {
  const stack = useRef<HTMLDivElement>(null);
  const busyUntil = useRef(0);
  const [layers, setLayers] = useState([{ id, content: children }]);
  const [shownId, setShownId] = useState(id);

  // Se guarda lo último de cada capa: la que sale queda como estaba.
  const current = layers.find((layer) => layer.id === id);
  if (!current) {
    setLayers([...layers, { id, content: children }]);
  } else if (current.content !== children) {
    setLayers(layers.map((layer) => (layer.id === id ? { id, content: children } : layer)));
  }

  useEffect(() => {
    let isLatest = true;
    let timer: ReturnType<typeof setTimeout>;
    const images = stack.current?.querySelectorAll<HTMLImageElement>("[data-current=true] img") ?? [];

    Promise.allSettled(Array.from(images, (image) => image.decode())).then(() => {
      if (!isLatest) return;
      // Un fundido por vez: con dos encimados, el que sale se va antes de que llegue el que entra.
      timer = setTimeout(() => {
        busyUntil.current = performance.now() + FADE_MS;
        setShownId(id);
      }, busyUntil.current - performance.now());
    });

    return () => {
      isLatest = false;
      clearTimeout(timer);
    };
  }, [id]);

  useEffect(() => {
    if (shownId !== id) return;
    const timer = setTimeout(() => {
      setLayers((all) => (all.length > 1 ? all.filter((layer) => layer.id === id) : all));
    }, FADE_MS * 2);
    return () => clearTimeout(timer);
  }, [id, shownId]);

  return (
    <div ref={stack} className={s.stack} style={{ "--fade": `${FADE_MS}ms` } as CSSProperties}>
      {layers.map((layer) => (
        <div
          key={layer.id}
          data-current={layer.id === id}
          data-shown={layer.id === shownId}
          aria-hidden={layer.id !== id}
          className={s.layer}
        >
          {layer.content}
        </div>
      ))}
    </div>
  );
}
