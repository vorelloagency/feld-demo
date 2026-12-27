"use client";

import { useId, useRef, type PointerEvent, type ReactNode, type Ref } from "react";
import { X } from "lucide-react";
import { global } from "@/content";
import s from "./dialog.module.css";

interface DialogProps {
  id?: string;
  ref?: Ref<HTMLDialogElement>;
  title: string;
  /** `side` ocupa el alto completo a la derecha; `center` es una ventana. */
  variant?: "side" | "center";
  onClose?: () => void;
  children: ReactNode;
}

const isOutside = (event: PointerEvent<HTMLDialogElement>) => {
  const box = event.currentTarget.getBoundingClientRect();
  return (
    event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom
  );
};

/** Al abrir, el foco va al título: se lee dónde estás y Tab sigue por el contenido. */
const focusFirst = (heading: HTMLHeadingElement | null) => heading?.setAttribute("autofocus", "");

/**
 * Diálogo nativo. Se abre con `showModal()`: el navegador se ocupa del foco, de
 * Esc, de bloquear el fondo y de devolver el foco al cerrar.
 */
export function Dialog({ id, ref, title, variant = "center", onClose, children }: DialogProps) {
  const titleId = useId();
  const pressedOutside = useRef(false);

  return (
    <dialog
      id={id}
      ref={ref}
      aria-labelledby={titleId}
      closedby="any"
      className={`${s.dialog} ${s[variant]}`}
      onClose={onClose}
      // Safari todavía no entiende `closedby`: clic afuera, a mano.
      onPointerDown={(event) => {
        pressedOutside.current = isOutside(event);
      }}
      onPointerUp={(event) => {
        if (pressedOutside.current && isOutside(event)) event.currentTarget.close();
      }}
    >
      <header className={s.header}>
        <h1 id={titleId} ref={focusFirst} tabIndex={-1} className="title text-title-3">
          {title}
        </h1>
        <form method="dialog">
          <button type="submit" aria-label={global.close} className={s.close}>
            <X aria-hidden="true" />
          </button>
        </form>
      </header>
      {children}
    </dialog>
  );
}
