import type { RenderId } from "@/lib/media/renders";
import { ArtRender } from "./ArtRender";

interface RenderProps {
  id: RenderId;
  alt: string;
  sizes: string;
  /** Solo para la imagen que se ve al abrir la página. */
  priority?: boolean;
  className?: string;
}

/** Una toma del producto, con el mismo encuadre en cualquier ventana. */
export function Render({ id, sizes, ...props }: RenderProps) {
  return <ArtRender sources={[]} fallback={{ id, sizes }} {...props} />;
}
