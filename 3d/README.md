# Modelo 3D de Feld

Todas las imágenes del producto salen de este modelo. Las medidas vienen de
`lib/domain/product-geometry.ts`, la misma fuente que usa la ficha técnica.

## Regenerar

```bash
node --experimental-strip-types 3d/export-geometry.ts   # medidas → geometry.json
cd 3d
blender -b --factory-startup --python batch.py -- sala   # render y color → out/
cd .. && npm run media                                   # out/ → public/renders
```

Requiere Blender 5.3. `batch.py` saltea lo que ya existe (`--rehacer` lo vuelve
a hacer), acepta comodines (`'frente-*'`) y, para probar, `--escala 0.4 --muestras 48`.
Conviene una toma por proceso: Blender acumula memoria entre una y otra.

## Tomas

| Toma | Qué es |
| --- | --- |
| `papel-16x9`, `papel-21x9` | Contenido de la pantalla. Va primero: las demás lo usan, y el pie de la web también. |
| `sala`, `sala-v` | La habitación, ancha y vertical. Un solo render da mañana, mediodía, tarde y noche. |
| `carta`, `carta-v` | La carta de grises, con la misma cámara que la habitación. |
| `giro`, `reposo-dorso` | 28 cuadros del frente a los puertos, y el último a más resolución para la versión sin movimiento. |
| `acerca-01` a `acerca-12` | La cámara avanzando del último cuadro del giro a la toma de los puertos. |
| `puertos`, `cable-00` a `cable-11` | La bahía de cerca y el cable entrando. |
| `frente-*`, `hoy-*`, `notebook` | De frente y a la misma escala: 2 px por milímetro. |
| `dorso-*` | Por detrás, con cada soporte y accesorio. |
| `vidrio-*` | La misma ventana reflejada en cada vidrio. |

## Archivos

- `feld_model.py`: el monitor, las peanas, los puertos y los cables.
- `feld_scenes.py`: la habitación, la carta, los papeles y el estudio.
- `approach.py`: el camino de la cámara hasta los puertos y qué abarca cada cuadro.
- `engine.py`, `render.py`, `batch.py`: Cycles, la lista de tomas y el lote.
- `passes.py`, `grade.py`: reducción de ruido, horas del día y color final.
- `muestras.json`: pintura de las dos muestras de la carta. Se recalcula con
  `grade.py -- carta --calibrar`, para que ambas den #777777.

## Reglas

- El gris de Feld es `#777777`. El contenido de la pantalla se balancea sobre el
  papel gris, así que ese cuadrado da el mismo valor.
- La luz de la pantalla se suma después del revelado de la sala, sin tocarla: el
  monitor muestra los mismos valores a toda hora. Lo único que varía es el
  reflejo de la sala en el vidrio: menos de un nivel de 255 en los tonos medios y
  hasta tres en los oscuros (ΔE 0,5 como máximo entre la mañana y la noche).
- Las cámaras del giro y de los puertos son las dos puntas del acercamiento: si se
  mueve una, hay que volver a hacer los cuadros `acerca-*`.
- Si cambia una medida, un test avisa que `geometry.json` quedó viejo.
