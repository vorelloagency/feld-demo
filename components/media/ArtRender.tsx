import { Fragment } from "react";
import { getRender, type RenderId } from "@/lib/media/renders";

interface ArtRenderProps {
  /** Encuadres para otras ventanas: vale el primero cuyo `media` se cumple. */
  sources: readonly { id: RenderId; media: string; sizes: string }[];
  fallback: { id: RenderId; sizes: string };
  alt: string;
  /** Solo para la imagen que se ve al abrir la página. */
  priority?: boolean;
  className?: string;
}

/** Una imagen con encuadres distintos según la ventana. El `<picture>` no ocupa lugar en la maqueta. */
export function ArtRender({ sources, fallback, alt, priority, className }: ArtRenderProps) {
  const { width, height, avif, webp, src } = getRender(fallback.id);
  return (
    <picture className="contents">
      {sources.map(({ id, media, sizes }) => {
        const render = getRender(id);
        const shared = { media, sizes, width: render.width, height: render.height };
        return (
          <Fragment key={media}>
            {render.avif && <source type="image/avif" srcSet={render.avif} {...shared} />}
            <source type="image/webp" srcSet={render.webp} {...shared} />
          </Fragment>
        );
      })}
      {avif && <source type="image/avif" srcSet={avif} sizes={fallback.sizes} />}
      {/* `src` va último: React asigna en orden y Safari empezaría a bajarla sin mirar lo demás. */}
      <img
        alt={alt}
        width={width}
        height={height}
        fetchPriority={priority ? "high" : undefined}
        loading={priority ? undefined : "lazy"}
        decoding={priority ? undefined : "async"}
        draggable={false}
        className={className}
        sizes={fallback.sizes}
        srcSet={webp}
        src={src}
      />
    </picture>
  );
}
