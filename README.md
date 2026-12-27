# Feld

Tienda de una marca ficticia de monitores, hecha por Vorello como caso conceptual. Los productos no existen: todas las imágenes salen de un modelo 3D propio. El pedido es una demostración y no cobra ni envía nada.

## Rutas

- `/`: un día en la misma habitación, la prueba de los dos grises, el monitor por detrás y los tres modelos a escala.
- `/configurar`: modelo, vidrio, soporte y accesorios, con la imagen de lo elegido. Comprueba la computadora y la mesa.
- `/comparar`: los tres modelos frente al monitor que la persona ya tiene.
- `/proforma`: documento para compras de empresa, imprimible y en PDF.

## Comandos

```bash
npm run dev        # desarrollo
npm run test       # reglas de negocio y qué imagen lleva cada configuración
npm run typecheck
npm run lint       # también impide importar GSAP fuera de *.motion.ts
npm run build
npm run media      # exporta 3d/out a public/renders (AVIF y WebP)
```

## Cómo está organizado

- `lib/domain/`: catálogo, compatibilidad, precios, medidas, proforma. Funciones puras, sin React, con tests.
- `lib/domain/product-geometry.ts`: única fuente de medidas. De ahí salen la ficha, la mesa a escala y el modelo 3D.
- `content/es/`: todos los textos. Los de la interfaz entran por `content/index.ts`; los que usan las reglas (`content/es/dominio/`), por `content/dominio.ts`. Otro idioma es otra carpeta con la misma forma.
- `lib/gsap/`, `lib/scroll/` y `*.motion.ts`: lo único que toca GSAP.
- `lib/media/product-shots.ts`: qué imagen corresponde a cada configuración.
- `lib/media/renders.generated.ts`: lista de imágenes, con lo que abarca cada una en milímetros. La escribe `npm run media`.
- `3d/`: modelo y renders. Ver `3d/README.md`.
