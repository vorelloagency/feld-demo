import { ViewTransition, type ComponentProps } from "react";
import type { RenderId } from "@/lib/media/renders";

interface TravelingShotProps extends ComponentProps<"div"> {
  id: RenderId;
}

/**
 * La caja de una toma que puede estar en dos páginas. Si al pasar de una a otra
 * las dos la muestran, viaja de un lugar al otro: es el mismo monitor. En cada
 * página va una sola vez, porque su nombre no se puede repetir. Con «Atrás» la
 * mueve `ReturnTrip`.
 */
export function TravelingShot({ id, ...props }: TravelingShotProps) {
  return (
    <ViewTransition name={id} share="travel" default="none">
      <div data-shot={id} {...props} />
    </ViewTransition>
  );
}
