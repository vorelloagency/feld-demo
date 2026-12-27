/**
 * Exporta los renders de `3d/out/` para la web: las tomas en varios anchos, las
 * secuencias, las máscaras del título, la imagen para compartir y el manifiesto.
 *
 *   nice -n 15 node scripts/build-media.mjs [--estricto]
 *   node scripts/build-media.mjs --origen <carpeta> --destino <carpeta>
 *
 * Exporta lo que existe, saltea lo que ya está hecho y lista lo que falta; con
 * `--estricto`, si falta algo termina con error. Con `--destino` escribe todo en
 * esa carpeta, también el manifiesto: sirve para probar sin tocar el sitio.
 */

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import sharp from "sharp";

const { values: options } = parseArgs({
  options: {
    origen: { type: "string" },
    destino: { type: "string" },
    estricto: { type: "boolean", default: false },
  },
});

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = path.resolve(options.origen ?? path.join(ROOT, "3d/out"));
const output = (inProject, inTest) =>
  options.destino ? path.resolve(options.destino, inTest) : path.join(ROOT, inProject);
const FOLDER = output("public/renders", "renders");
const MANIFEST = output("lib/media/renders.generated.ts", "renders.generated.ts");
const SHARE_IMAGE = output("app/opengraph-image.jpg", "opengraph-image.jpg");

// La máquina que renderiza tiene 8 GB: dos hilos y una imagen por vez.
sharp.concurrency(2);
sharp.cache(false);

const PAPER = 119; // #777777, el papel gris que muestra la pantalla
const PAGE = 235; // #ebebeb, el fondo de la página y de todo producto
const PENDING = "pendiente";

/**
 * Compresión. Por debajo de 90 el AVIF borra a manchones la fibra de los papeles, y
 * sin submuestreo los bordes de color puro quedan limpios. Los recortes van solo en
 * WebP, que guarda la transparencia sin pérdida: sobre un fondo liso, un resto de alfa se
 * ve. En el giro y el acercamiento manda el peso: se bajan enteros y cada cuadro dura un
 * instante. El cable no: una vez conectado queda quieto a la vista.
 */
const CODECS = {
  opaque: {
    avif: { quality: 90, effort: 3, chromaSubsampling: "4:4:4" },
    webp: { quality: 90, effort: 4, smartSubsample: true },
  },
  cutout: { webp: { quality: 90, effort: 4, smartSubsample: true } },
  frame: { webp: { quality: 77, effort: 4, smartSubsample: true } },
  mask: { webp: { lossless: true, effort: 6 } },
};

/** Entra en el sello: hay que subirlo cuando cambia el tratamiento de los píxeles. */
const RECIPE = 2;

// --- Qué se exporta ----------------------------------------------------------

const geometry = JSON.parse(readFileSync(path.join(ROOT, "3d/geometry.json"), "utf8"));
const HOURS = ["manana", "mediodia", "tarde", "noche"];
const MODELS = { 27: "feld-27", 32: "feld-32-ref", 38: "feld-38-wide" };
const CURRENT = { 24: "24-1080p", 27: "27-4k", 34: "34-uwqhd" };

const frame = (widthMm, heightMm, bottomMm) => ({ widthMm: Number(widthMm.toFixed(3)), heightMm, bottomMm });
const BACK_FRAME = frame(1200, 750, -90);
const TURN_FRAME = frame(980, 735, -105.5);

/**
 * A cuántos milímetros del borde empieza a apagarse la sombra: sigue más allá de la
 * toma y, si no, el corte se vería contra la página. Con `cable` se apaga también el
 * cable, que cuelga de la mesa y se va de cuadro.
 */
const FRONT_FADE = { side: 60, bottom: 18 };
const BACK_FADE = { side: 100, bottom: 80 };

/** Un accesorio lleva solo la sombra que lo toca: aparece entre estos niveles de diferencia. */
const CONTACT_SHADOW = [6, 18];

/**
 * Todos los identificadores que usa la web. `size` es el tamaño esperado del
 * original: permite reconocer una toma vieja y escribir el manifiesto aunque falte.
 */
function buildPlan() {
  const plan = {};
  const wide = [4276, 1800]; // con sangrado a los costados: el 16:10 es el centro exacto
  for (const [room, tail] of [...HOURS.map((hour) => ["sala", `-${hour}`]), ["carta", ""]]) {
    const vertical =
      room === "sala"
        ? { size: [1428, 2100], widths: [750, 1080, 1428] }
        : { size: [1260, 2730], widths: [640, 945, 1260] };
    plan[`${room}${tail}`] = { kind: "center", from: [`${room}${tail}`], size: wide, widths: [1440, 2160, 2880] };
    plan[`${room}-ancha${tail}`] = { kind: "opaque", from: [`${room}${tail}`], size: wide, widths: [1920, 2880, 4276] };
    plan[`${room}-v${tail}`] = { kind: "opaque", from: [`${room}-v${tail}`], ...vertical };
  }

  // Los papeles que muestra el monitor del pie: el recorte va en la pantalla ancha.
  const papers = (id, from, size, crop) => {
    plan[id] = { kind: "detail", from: [from], size, widths: [480, 960], crop };
  };
  papers("papeles", "papel-16x9", [2560, 1440], { left: 0.262, top: 0, width: 0.473, height: 1 });
  papers("papeles-v", "papel-21x9", [2560, 1080], { left: 0, top: 0, width: 1, height: 1 });

  const cutout = (id, size, widths, place) => {
    plan[id] = { kind: "cutout", from: [id], size, widths, page: PAGE, ...place };
  };
  cutout("puertos", [2400, 1500], [1200, 1800, 2400]);
  plan["puertos-cable"] = { kind: "joined", from: ["puertos", "cable-11"], size: [2400, 1500], widths: [800, 1600, 2400], page: PAGE };
  cutout("reposo-dorso", [2160, 1620], [1080, 1620, 2160], { frame: TURN_FRAME, fade: BACK_FADE });

  // De frente, 2 px por milímetro: el producto con 40 mm de aire a cada lado.
  const front = (id, productMm, heightMm = 580) => {
    const width = Math.floor((productMm + 80) * 2);
    cutout(id, [width, heightMm * 2], [480, 960, width], { frame: frame(productMm + 80, heightMm, -25), fade: FRONT_FADE });
  };
  const back = (id, kind, from) => {
    const fade = { ...BACK_FADE, cable: id.includes("cable") };
    plan[id] = { kind, from, size: [2000, 1250], widths: [640, 1280, 2000], page: PAGE, frame: BACK_FRAME, fade };
    if (kind === "layer") plan[id].contact = CONTACT_SHADOW;
  };
  for (const [k, model] of Object.entries(MODELS)) {
    const { widthMm, heightMm } = geometry.models[model];
    const hooded = k !== "38"; // el 38 Wide no lleva visera ni gira a vertical
    const extras = hooded ? ["barra", "visera"] : ["barra"];
    for (const stand of ["peana", "vesa"]) {
      front(`frente-${k}-${stand}`, widthMm);
      for (const extra of extras) front(`frente-${k}-${stand}-${extra}`, widthMm);
    }
    if (hooded) for (const tail of ["", "-vesa"]) front(`frente-${k}-vertical${tail}`, heightMm, 800);
    for (const stand of ["fija", "altura", ...(hooded ? ["giro"] : []), "vesa"]) {
      back(`dorso-${k}-${stand}`, "cutout", [`dorso-${k}-${stand}`]);
    }
    for (const extra of [...extras, "cable"]) {
      back(`dorso-${k}-capa-${extra}`, "layer", [`dorso-${k}-altura`, `dorso-${k}-${extra}`]);
    }
    back(`dorso-${k}-capa-cable-vesa`, "layer", [`dorso-${k}-vesa`, `dorso-${k}-cable-vesa`]);
    for (const glass of ["estandar", "nano"]) cutout(`vidrio-${k}-${glass}`, [2000, 1250], [640, 1280, 2000]);
  }
  for (const [k, kind] of Object.entries(CURRENT)) front(`hoy-${k}`, geometry.currentMonitors[kind].widthMm);
  cutout("notebook", [784, 600], [392, 784], { frame: frame(392, 300, -25), fade: FRONT_FADE });
  return plan;
}

const numbered = (name, count, first = 0) =>
  Array.from({ length: count }, (_, i) => `${name}-${String(first + i).padStart(2, "0")}`);
const TURN = { frames: numbered("giro", 28), size: [1440, 1080], widths: [1440, 720], page: PAGE, frame: TURN_FRAME, fade: BACK_FADE };
/** De la cámara del giro a la de los puertos. El lugar 0 es el último cuadro del giro. */
const APPROACH = {
  frames: numbered("acerca", 12, 1),
  zones: "acerca.json", // lo escribe el render: dónde cae `puertos` en cada cuadro
  size: [1600, 1000],
  widths: [1600, 800],
  page: PAGE,
  frame: { widthMm: 1, heightMm: 1 }, // acá el desvanecido va en fracciones del cuadro
  fade: { side: 0.1, bottom: 0.11 },
};
const CABLE = {
  base: "puertos",
  frames: numbered("cable", 12),
  size: [2400, 1500],
  widths: [2400, 1200],
  page: PAGE,
  // Opacidad mínima de una sombra leve. Con menos haría falta un color extremo para
  // llegar al tono, y al comprimir mancharía a los píxeles opacos de al lado.
  shade: 0.25,
};

/**
 * En fracciones de la toma: el centro del papel gris de la pantalla y hasta dónde
 * llega la pared libre, arriba del monitor. Salen de los encuadres `SALA` y `SALA_V`
 * de `3d/render.py`: si cambian allá, hay que cambiarlos acá.
 */
const ROOM = {
  landscape: { paper: [0.356, 0.533], wall: 0.215 },
  portrait: { paper: [0.309, 0.687], wall: 0.532 },
};

const SUN_MASKS = {
  landscape: { id: "mascara-sol", from: "sala-tarde", size: [4276, 1800], center: true, limit: ROOM.landscape.wall, width: 1440 },
  portrait: { id: "mascara-sol-v", from: "sala-v-tarde", size: [1428, 2100], center: false, limit: ROOM.portrait.wall, width: 1080 },
};

// --- Originales --------------------------------------------------------------

const original = (name) => path.join(SOURCE, `${name}.png`);

/** Por qué un original todavía no sirve, o `undefined` si se puede exportar. */
async function problemWith(name, [width, height], transparent) {
  const file = original(name);
  if (!existsSync(file)) return "no está";
  if (Date.now() - statSync(file).mtimeMs < 5000) return "se está escribiendo";
  const found = await sharp(file).metadata();
  if (Math.abs((found.width * height) / (found.height * width) - 1) > 0.01) return "es de un encuadre viejo";
  if (transparent && !found.hasAlpha) return "es una versión vieja, sin transparencia";
}

/** Sale del contenido de los originales y de todo lo que decide cómo se exportan. */
function sealOf(names, settings) {
  const hash = createHash("sha256");
  for (const name of names) hash.update(readFileSync(original(name)));
  return hash.update(JSON.stringify([RECIPE, settings])).digest("hex").slice(0, 8);
}

// --- Píxeles -----------------------------------------------------------------
// Una imagen en memoria es { data, width, height, channels }, de ocho bits.

const open = ({ data, width, height, channels }) => sharp(data, { raw: { width, height, channels } });
const byte = (value) => Math.max(0, Math.min(255, Math.round(value)));

async function pixels(pipeline) {
  const { data, info } = await pipeline.raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height, channels: info.channels };
}

/** Un canal solo hay que pedirlo: si no, sharp devuelve tres iguales. */
const keepChannels = (image, pipeline) => pixels(image.channels === 1 ? pipeline.toColourspace("b-w") : pipeline);
const blur = (image, sigma) => keepChannels(image, open(image).blur(sigma));
const resize = (image, width) =>
  image.width === width ? image : keepChannels(image, open(image).resize({ width }));

async function readOpaque(name, center = false) {
  const image = sharp(original(name)).removeAlpha();
  if (!center) return pixels(image);
  const { width, height } = await image.metadata();
  const crop = Math.round(height * 1.6);
  return pixels(image.extract({ left: Math.round((width - crop) / 2), top: 0, width: crop, height }));
}

/** El producto ya apoyado sobre el fondo de la página, y su alfa aparte. */
async function readCutout(name, { frame, fade }) {
  const { data, width, height } = await pixels(sharp(original(name)));
  const flat = Buffer.alloc(width * height * 3);
  const alpha = Buffer.alloc(width * height);
  const [side, bottom] = fade ? [(fade.side / frame.widthMm) * width, (fade.bottom / frame.heightMm) * height] : [];
  for (let i = 0; i < alpha.length; i++) {
    const color = data.subarray(i * 4, i * 4 + 3);
    let a = data[i * 4 + 3];
    const isShadow = a < 128 && color.every((value) => value < 12);
    // El render deja en toda la mesa un velo de uno o dos niveles, con borde recto.
    if (isShadow) a *= Math.max(0, Math.min(1, (a - 2) / 6));
    if (fade && (isShadow || fade.cable)) {
      const [x, y] = [i % width, Math.floor(i / width)];
      a *= ease(Math.min(x, width - 1 - x) / side) * ease((height - 1 - y) / bottom);
    }
    alpha[i] = byte(a);
    for (let c = 0; c < 3; c++) flat[i * 3 + c] = byte(PAGE + (color[c] - PAGE) * (a / 255));
  }
  return { flat: { data: flat, width, height, channels: 3 }, alpha: { data: alpha, width, height, channels: 1 } };
}

/** De 0 a 1, con entrada y salida suaves. */
function ease(progress) {
  const t = Math.max(0, Math.min(1, progress));
  return t * t * (3 - 2 * t);
}

/** Opacidad mínima para llegar de `from` a `to` con un color que exista. */
const needed = (from, to) => (to > from ? (to - from) / (255 - from) : (from - to) / Math.max(from, 1));

/** Guarda en el píxel `i` el color translúcido que lleva de `from` a `to`. */
function writeTranslucent(data, i, from, to, alpha) {
  let a = alpha;
  for (let c = 0; c < 3; c++) a = Math.max(a, needed(from[c], to[c]));
  for (let c = 0; c < 3; c++) data[i * 4 + c] = byte((to[c] - (1 - a) * from[c]) / a);
  data[i * 4 + 3] = byte(a * 255);
}

/**
 * Recorte para apoyar sobre #ebebeb. Ahí se ve igual que el original, con un nivel
 * de tolerancia; lo que cambia es cómo se guarda. Lo casi opaco pasa a opaco, y la
 * sombra es negro con un alfa por cada tono que la pantalla puede mostrar, sin
 * grano. El alfa va sin pérdida y con el grano del render pesaba más del doble.
 */
async function cutout(flat, alpha) {
  const { width, height } = flat;
  const smooth = await blur(flat, 3);
  const data = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const a = alpha.data[i];
    if (a === 0) continue;
    const color = flat.data.subarray(i * 3, i * 3 + 3);
    if (a >= 230) {
      data.set(color, i * 4);
      data[i * 4 + 3] = 255;
      continue;
    }
    const average = smooth.data[i * 3 + 1];
    const tone = Math.abs(average - color[1]) <= 1 ? average : color[1];
    const isShadow = tone <= PAGE && color.every((value) => Math.abs(value - tone) <= 1);
    if (isShadow) data[i * 4 + 3] = byte(((PAGE - tone) / PAGE) * 255);
    else writeTranslucent(data, i, [PAGE, PAGE, PAGE], color, a / 255);
  }
  return { data, width, height, channels: 4 };
}

/** Cuántos niveles cambia, como mínimo, un píxel que tapa un objeto. Otra luz cambia menos. */
const OBJECT = 96;

/**
 * Capa que, puesta sobre `base`, da `target`; los dos ya sobre el fondo de la página. Tiene dos usos:
 *
 * - El cable se ve a pantalla completa y siempre sobre la misma toma. Lo que cambia va
 *   exacto y opaco; una sombra leve va suavizada y translúcida, sin el ruido que hay
 *   entre dos renders y sin un escalón donde termina.
 * - Los accesorios (`contact`) van también sobre las otras peanas y sobre el montaje
 *   VESA, que no tiene mesa: llevan solo el objeto y la sombra que lo toca, translúcida
 *   para que se siga viendo la base que haya abajo.
 */
async function layerBetween(base, target, { contact, shade = 0 } = {}) {
  const { width, height } = base;
  const size = width * height;
  const diff = Buffer.alloc(size);
  const change = Buffer.alloc(size * 4);
  for (let i = 0; i < size; i++) {
    for (let c = 0; c < 3; c++) {
      const levels = target.data[i * 3 + c] - base.data[i * 3 + c];
      diff[i] = Math.max(diff[i], Math.abs(levels));
      change[i * 4 + c] = byte(128 + levels * 8); // en octavos, para suavizar sin perder precisión
    }
  }
  const [exactFrom, shadeFrom] = contact ? [contact[0], contact[0]] : [4, 1];
  const around = await blur({ data: diff.map((v) => Math.min(255, v * 8)), width, height, channels: 1 }, 2);
  const levelOf = (i) => Math.max(diff[i], around.data[i] / 8);
  // Con alfa 0, lo que va exacto no entra en el promedio de sus vecinos.
  for (let i = 0; i < size; i++) change[i * 4 + 3] = levelOf(i) >= exactFrom ? 0 : 255;
  const smooth = await blur({ data: change, width, height, channels: 4 }, width / 400);
  const shadeOf = (i) => [0, 1, 2].map((c) => (smooth.data[i * 4 + c] - 128) / 8);

  const isIn = diff.map((_, i) =>
    levelOf(i) >= exactFrom || shadeOf(i).some((v) => Math.abs(v) >= shadeFrom) ? 1 : 0
  );
  dropLoose(isIn, contact ? diff.map((v) => (v > OBJECT ? 1 : 0)) : isIn, width);

  const data = Buffer.alloc(size * 4);
  for (let i = 0; i < size; i++) {
    if (!isIn[i]) continue;
    const from = base.data.subarray(i * 3, i * 3 + 3);
    const to = target.data.subarray(i * 3, i * 3 + 3);
    const level = levelOf(i);
    if (contact) {
      const kept = ease((level - contact[0]) / (contact[1] - contact[0]));
      const faded = [0, 1, 2].map((c) => from[c] + (to[c] - from[c]) * kept);
      if (kept > 0) writeTranslucent(data, i, from, faded, Math.min(1, level / 12));
    } else if (level >= exactFrom) {
      writeTranslucent(data, i, from, to, 1);
    } else {
      writeTranslucent(data, i, from, shadeOf(i).map((v, c) => from[c] + v), shade);
    }
  }
  const layer = { data, width, height, channels: 4 };
  // Un accesorio deja afuera a propósito la sombra que no lo toca.
  const limit = contact ? 2 : 1;
  const error = distance(over(base, layer), target);
  if (error >= limit) throw new Error(`base + capa no reproduce la toma: ${error.toFixed(2)} niveles de error medio`);
  return layer;
}

/**
 * Vacía las manchas sin suficientes píxeles que cuenten. Mira por celdas: así los
 * puntos de la rejilla que tapa un accesorio son parte de él, aunque estén sueltos.
 */
function dropLoose(isIn, counts, width) {
  const cell = Math.ceil(width / 500);
  const columns = Math.ceil(width / cell);
  const cellOf = (i) => Math.floor(i / width / cell) * columns + Math.floor((i % width) / cell);
  const weights = new Map(); // celda con algo → píxeles que cuentan
  for (let i = 0; i < isIn.length; i++) {
    if (isIn[i]) weights.set(cellOf(i), (weights.get(cellOf(i)) ?? 0) + counts[i]);
  }
  const around = [-1, 1].flatMap((d) => [d, d * columns, d * columns - 1, d * columns + 1]);
  const kept = new Set();
  const seen = new Set();
  for (const start of weights.keys()) {
    if (seen.has(start)) continue;
    const blob = new Set([start]);
    let total = 0;
    for (const one of blob) {
      seen.add(one);
      total += weights.get(one);
      for (const step of around) if (weights.has(one + step)) blob.add(one + step);
    }
    if (total >= isIn.length * 0.001) for (const one of blob) kept.add(one);
  }
  for (let i = 0; i < isIn.length; i++) if (isIn[i] && !kept.has(cellOf(i))) isIn[i] = 0;
}

/** Una capa puesta sobre una imagen opaca. */
function over(base, layer) {
  const data = Buffer.alloc(base.data.length);
  for (let i = 0; i < base.width * base.height; i++) {
    const a = layer.data[i * 4 + 3] / 255;
    for (let c = 0; c < 3; c++) data[i * 3 + c] = byte(layer.data[i * 4 + c] * a + base.data[i * 3 + c] * (1 - a));
  }
  return { ...base, data };
}

/** Diferencia media por canal, en niveles de 255. */
function distance(a, b) {
  let sum = 0;
  for (let i = 0; i < a.data.length; i++) sum += Math.abs(a.data[i] - b.data[i]);
  return sum / a.data.length;
}

const LINEAR = Float64Array.from({ length: 256 }, (_, v) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4));

/** Dónde el sol de la tarde pega en la pared: ahí el título va en negro y no en blanco. */
async function sunMask({ from, center, limit, width }) {
  const wall = await blur(await readOpaque(from, center), 2);
  const data = Buffer.alloc(wall.width * wall.height * 4);
  for (let i = 0; i < wall.width * Math.floor(wall.height * limit); i++) {
    const [r, g, b] = wall.data.subarray(i * 3, i * 3 + 3);
    if (0.2126 * LINEAR[r] + 0.7152 * LINEAR[g] + 0.0722 * LINEAR[b] > 0.18) data[i * 4 + 3] = 255;
  }
  // Interpolación lineal: la habitual deja un halo tenue alrededor de un borde duro.
  return pixels(open({ ...wall, data, channels: 4 }).resize({ width: Math.min(width, wall.width), kernel: "linear" }));
}

/** Para cada tipo de imagen, una función que da sus píxeles al ancho pedido. */
const loaders = {
  async opaque([name]) {
    const image = await readOpaque(name);
    return (width) => resize(image, width);
  },
  async center([name]) {
    const image = await readOpaque(name, true);
    return (width) => resize(image, width);
  },
  async detail([name], { crop }) {
    const image = await cropTo(await readOpaque(name), crop);
    return (width) => resize(image, width);
  },
  async cutout([name], spec) {
    const { flat, alpha } = await readCutout(name, spec);
    return async (width) => cutout(await resize(flat, width), await resize(alpha, width));
  },
  async layer(names, spec) {
    const [base, target] = [await readCutout(names[0], spec), await readCutout(names[1], spec)];
    return async (width) => layerBetween(await resize(base.flat, width), await resize(target.flat, width), spec);
  },
  /** La base con su capa ya puesta: fuera del accesorio es idéntica a la base sola. */
  async joined(names, spec) {
    const [base, target] = [await readCutout(names[0], spec), await readCutout(names[1], spec)];
    return async (width) => {
      const flat = await resize(base.flat, width);
      const alpha = await resize(base.alpha, width);
      const layer = await layerBetween(flat, await resize(target.flat, width));
      const joint = alpha.data.map((a, i) => 255 - byte(((255 - a) * (255 - layer.data[i * 4 + 3])) / 255));
      return cutout(over(flat, layer), { ...alpha, data: joint });
    };
  },
};

// --- Archivos ----------------------------------------------------------------

async function encode(image, format, codec) {
  const file = await open(image)[format](codec).toBuffer();
  if (image.channels === 3) return file;
  const decoded = await pixels(sharp(file).ensureAlpha());
  for (let i = 3; i < image.data.length; i += 4) {
    if (decoded.data[i] !== image.data[i]) throw new Error("el alfa exportado no es igual al original");
  }
  return file;
}

const used = new Set();
const nameOf = (id, width, hash, format) => `${id}-${width}.${hash}.${format}`;
const kb = (bytes) => (bytes < 10240 ? (bytes / 1024).toFixed(1).replace(".", ",") : Math.round(bytes / 1024));

/** Escribe los archivos que falten de una imagen. `load` solo corre si hace falta alguno. */
async function publish(id, hash, widths, codecs, load) {
  const formats = Object.keys(codecs);
  const isMissing = (width, format) => !existsSync(path.join(FOLDER, nameOf(id, width, hash, format)));
  for (const width of widths) for (const format of formats) used.add(nameOf(id, width, hash, format));
  if (!widths.some((width) => formats.some((format) => isMissing(width, format)))) return;

  const start = Date.now();
  const at = await load();
  const sizes = [];
  for (const width of widths) {
    const image = await at(width);
    const weights = [];
    for (const format of formats) {
      const file = await encode(image, format, codecs[format]);
      const destination = path.join(FOLDER, nameOf(id, width, hash, format));
      writeFileSync(`${destination}.tmp`, file); // un corte a la mitad no deja un archivo roto con nombre válido
      renameSync(`${destination}.tmp`, destination);
      weights.push(`${format} ${kb(file.length)}`);
    }
    sizes.push(`${width}: ${weights.join(", ")}`);
  }
  console.log(`${id}  ${sizes.join("  |  ")} KB  (${((Date.now() - start) / 1000).toFixed(0)} s)`);
}

// --- Exportación -------------------------------------------------------------

mkdirSync(FOLDER, { recursive: true });
const previous = existsSync(MANIFEST) ? await import(pathToFileURL(MANIFEST).href) : {};
const problems = new Map(); // original → por qué no sirve todavía
const pending = []; // lo que quedó sin exportar

/** Medida real de los originales, o `undefined` si alguno no sirve; queda anotado por qué. */
async function measure(names, size, transparent) {
  let first;
  for (const name of names) {
    const problem = await problemWith(name, size, transparent);
    if (problem) {
      problems.set(name, problem);
      continue;
    }
    const { width, height } = await sharp(original(name)).metadata();
    first ??= [width, height];
    if (width !== first[0]) problems.set(name, `mide ${width} px de ancho y ${names[0]}, ${first[0]}`);
  }
  return names.some((name) => problems.has(name)) ? undefined : first;
}

/** Entrada para lo que todavía no se puede exportar: medidas esperadas y sin sello. */
function missing(id, entry) {
  pending.push(id);
  return entry;
}

/**
 * Sin el original vale lo ya publicado: `3d/out/` no está en Git y se puede borrar.
 * Devuelve la entrada anterior solo si todos sus archivos siguen en la carpeta.
 */
function keep(entry, files) {
  if (!entry || files.some((name) => name.includes(PENDING) || !existsSync(path.join(FOLDER, name)))) return undefined;
  for (const name of files) used.add(name);
  return entry;
}

async function exportImage(id, spec) {
  const { kind, from, size, widths, frame, crop } = spec;
  const isOpaque = kind === "opaque" || kind === "center" || kind === "detail";
  const codecs = isOpaque ? CODECS.opaque : CODECS.cutout;
  const avif = isOpaque || undefined;
  const measured = await measure(from, size, !isOpaque);
  let [width, height] = measured ?? size;
  if (kind === "center") width = Math.round(height * 1.6);
  // Nunca se agranda, y un ancho casi igual al original no aporta nada.
  let list = [...widths.filter((w) => w < width * 0.95), width];
  if (kind === "detail") {
    // Se ve chico: alcanza con los anchos pedidos.
    height = Math.round((widths.at(-1) * height * crop.height) / (width * crop.width));
    width = widths.at(-1);
    list = widths;
  }
  if (!measured) {
    const old = previous.RENDERS?.[id];
    const files = old?.widths.flatMap((w) => Object.keys(codecs).map((format) => nameOf(id, w, old.hash, format)));
    return keep(old, files) ?? missing(id, { width, height, widths: list, hash: PENDING, avif, frame });
  }
  const hash = sealOf(from, { ...spec, codecs });
  await publish(id, hash, list, codecs, () => loaders[kind](from, spec));
  return { width, height, widths: list, hash, avif, frame };
}

/** Una secuencia comparte un sello: están todos los cuadros o no hay secuencia. */
async function exportSequence(name, sequence, old, extra) {
  const { frames, size } = sequence;
  const measured = await measure(frames, size, true);
  const [width, height] = measured ?? size;
  const widths = sequence.widths.map((w) => Math.min(w, width));
  const entry = {
    count: frames.length,
    width: widths[0],
    height: Math.round((widths[0] * height) / width),
    smallWidth: widths[1],
    smallHeight: Math.round((widths[1] * height) / width),
    ...extra,
    hash: PENDING,
  };
  if (!measured) {
    const sizes = [old?.width, old?.smallWidth];
    const files = frames.flatMap((id) => sizes.map((w) => nameOf(id, w, old?.hash, "webp")));
    return keep(old, files) ?? missing(name, entry);
  }
  entry.hash = sealOf(frames, { ...sequence, ...extra, codecs: CODECS.frame });
  for (const id of frames) await publish(id, entry.hash, widths, CODECS.frame, () => loaders.cutout([id], sequence));
  return entry;
}

const exportTurn = () => exportSequence("giro", TURN, previous.TURN, { frame: TURN.frame });

function exportApproach() {
  const file = path.join(SOURCE, APPROACH.zones);
  const zones = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : previous.APPROACH?.zones;
  if (zones?.length !== APPROACH.frames.length + 1) {
    problems.set(APPROACH.frames[0], `${APPROACH.zones} no coincide con la cantidad de cuadros`);
  }
  return exportSequence("acerca", APPROACH, previous.APPROACH, { zones });
}

const cropTo = (image, box) =>
  pixels(
    open(image).extract({
      left: Math.round(box.left * image.width),
      top: Math.round(box.top * image.height),
      width: Math.round(box.width * image.width),
      height: Math.round(box.height * image.height),
    })
  );

/** Rectángulo que abarca el cable en todos los cuadros, en fracciones de la toma. */
async function cableBox(width) {
  let [left, top, right, bottom, height] = [width, Infinity, 0, 0, 0];
  for (const id of CABLE.frames) {
    const layer = await (await loaders.layer([CABLE.base, id], CABLE))(width);
    height = layer.height;
    for (let i = 0; i < layer.width * layer.height; i++) {
      if (layer.data[i * 4 + 3] === 0) continue;
      const [x, y] = [i % layer.width, Math.floor(i / layer.width)];
      [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x + 1), Math.max(bottom, y + 1)];
    }
  }
  // Múltiplos de cuatro con algo de margen: a mitad de tamaño el recorte cae en píxeles enteros.
  const [x0, y0] = [left, top].map((v) => Math.max(0, Math.floor((v - 8) / 4) * 4));
  const [x1, y1] = [Math.min(width, Math.ceil((right + 8) / 4) * 4), Math.min(height, Math.ceil((bottom + 8) / 4) * 4)];
  return { left: x0 / width, top: y0 / height, width: (x1 - x0) / width, height: (y1 - y0) / height };
}

async function exportCable() {
  const names = [CABLE.base, ...CABLE.frames];
  const measured = await measure(names, CABLE.size, true);
  const widths = CABLE.widths.map((w) => Math.min(w, (measured ?? CABLE.size)[0]));
  const filesOf = (hash) => CABLE.frames.flatMap((id) => widths.map((w) => nameOf(id, w, hash, "webp")));
  const old = previous.CABLE;
  if (!measured) {
    const whole = { left: 0, top: 0, width: 1, height: 1 };
    const entry = { count: CABLE.frames.length, box: whole, width: widths[0], smallWidth: widths[1], hash: PENDING };
    return keep(old, filesOf(old?.hash)) ?? missing("cable", entry);
  }
  const hash = sealOf(names, { ...CABLE, codecs: CODECS.cutout });
  const done = old?.hash === hash && keep(old, filesOf(hash));
  if (done) return done;
  const box = await cableBox(widths[0]);
  for (const id of CABLE.frames) {
    await publish(id, hash, widths, CODECS.cutout, async () => {
      const at = await loaders.layer([CABLE.base, id], CABLE);
      return async (width) => cropTo(await at(width), box);
    });
  }
  return { count: CABLE.frames.length, box, width: widths[0], smallWidth: widths[1], hash };
}

async function exportSunMask(key) {
  const mask = SUN_MASKS[key];
  const measured = await measure([mask.from], mask.size, false);
  const old = previous.SUN_MASKS?.[key];
  if (!measured) {
    return keep(old, [path.basename(old ?? PENDING)]) ?? missing(mask.id, `/renders/${nameOf(mask.id, mask.width, PENDING, "webp")}`);
  }
  const width = Math.min(mask.width, mask.center ? Math.round(measured[1] * 1.6) : measured[0]);
  const hash = sealOf([mask.from], { ...mask, codecs: CODECS.mask });
  await publish(mask.id, hash, [width], CODECS.mask, async () => () => sunMask(mask));
  return `/renders/${nameOf(mask.id, width, hash, "webp")}`;
}

/** El color medio del piso, al pie de cada toma vertical. */
async function floorColors() {
  const colors = {};
  for (const hour of HOURS) {
    const name = `sala-v-${hour}`;
    const measured = await measure([name], [1428, 2100], false);
    if (!measured) {
      colors[hour] = previous.FLOOR?.[hour] ?? "#000000";
      continue;
    }
    const [width, height] = measured;
    const rows = Math.round(height * 0.01);
    const foot = sharp(original(name)).extract({ left: 0, top: height - rows, width, height: rows });
    const { data } = await pixels(foot.removeAlpha());
    const sum = [0, 0, 0];
    for (let i = 0; i < data.length; i++) sum[i % 3] += data[i];
    colors[hour] = `#${sum.map((total) => Math.round(total / (width * rows)).toString(16).padStart(2, "0")).join("")}`;
  }
  return colors;
}

/** 1200 × 630 con el monitor entero y la carta de grises, sin nada pegado al borde. */
async function exportShareImage() {
  const name = "sala-manana";
  const measured = await measure([name], [4276, 1800], false);
  if (!measured) return;
  const [width, height] = measured;
  const crop = { width: Math.round(height * 0.88 * (1200 / 630)), height: Math.round(height * 0.88) };
  const left = Math.round(width * 0.4327 - crop.width / 2); // el eje del monitor
  const image = await sharp(original(name))
    .extract({ left, top: Math.round(height * 0.07), ...crop })
    .resize(1200, 630)
    .jpeg({ quality: 90, chromaSubsampling: "4:4:4", mozjpeg: true })
    .toBuffer();
  writeFileSync(SHARE_IMAGE, image);
  console.log(`opengraph-image  ${kb(image.length)} KB`);
}

// --- Control del gris --------------------------------------------------------

/** Color medio del papel gris que muestra la pantalla: un cuadrado de 5 % del ancho. */
async function grayPaper(file) {
  const { width, height } = await sharp(file).metadata();
  const isTall = width < height;
  const [x, y] = ROOM[isTall ? "portrait" : "landscape"].paper;
  const view = isTall ? width : height * 1.6; // en la toma ancha el 16:10 es el centro
  const side = Math.round(view * 0.05);
  const zone = await pixels(
    sharp(file).extract({
      left: Math.round((width - view) / 2 + view * x - side / 2),
      top: Math.round(height * y - side / 2),
      width: side,
      height: side,
    })
  );
  const sum = [0, 0, 0];
  for (let i = 0; i < zone.data.length; i++) sum[i % 3] += zone.data[i];
  return sum.map((total) => total / (side * side));
}

// --- Manifiesto --------------------------------------------------------------

function literal(value) {
  if (Array.isArray(value)) return `[${value.map(literal).join(", ")}]`;
  if (typeof value !== "object") return JSON.stringify(value);
  const pairs = Object.entries(value).filter(([, item]) => item !== undefined);
  return `{ ${pairs.map(([key, item]) => `${key}: ${literal(item)}`).join(", ")} }`;
}

const manifestOf = ({ renders, turn, approach, cable, masks, floor }) => `// Archivo generado por scripts/build-media.mjs. No lo edites a mano.

export interface RenderFile {
  /** Tamaño del archivo más grande, en píxeles. */
  width: number;
  height: number;
  widths: readonly number[];
  hash: string;
  /** Las tomas sin transparencia están también en AVIF; el resto, solo en WebP. */
  avif?: true;
  /** Lo que abarca la toma en milímetros y a qué altura de la mesa empieza. */
  frame?: { widthMm: number; heightMm: number; bottomMm: number };
}

export const RENDERS = {
${Object.entries(renders).map(([id, entry]) => `  "${id}": ${literal(entry)},`).join("\n")}
} as const satisfies Record<string, RenderFile>;

export type RenderId = keyof typeof RENDERS;

/** Giro del producto, de frente a puertos. */
export const TURN = ${literal(turn)} as const;

/**
 * La cámara va del último cuadro del giro a la toma \`puertos\`. \`zones\` dice dónde
 * cae esa toma en cada cuadro, empezando por el del giro: izquierda, arriba y ancho,
 * en fracciones del cuadro.
 */
export const APPROACH = ${literal(approach)} as const;

/**
 * El cable entrando en la bahía, como capas sobre \`puertos\`. \`box\` es el lugar que
 * ocupan, en fracciones de la toma; los anchos son los de la toma entera.
 */
export const CABLE = ${literal(cable)} as const;

/** Dónde pega el sol de la tarde en la pared, para el color del título. */
export const SUN_MASKS = ${literal(masks)} as const;

/** El piso al pie de las tomas verticales: prolonga la habitación debajo de la barra de Safari. */
export const FLOOR = ${literal(floor)} as const;
`;

// --- Todo junto --------------------------------------------------------------

const plan = buildPlan();
const renders = {};
for (const [id, spec] of Object.entries(plan)) renders[id] = await exportImage(id, spec);
const turn = await exportTurn();
const approach = await exportApproach();
const cable = await exportCable();
const masks = { landscape: await exportSunMask("landscape"), portrait: await exportSunMask("portrait") };
const floor = await floorColors();
await exportShareImage();

// El gris de Feld es lo que la web promete: si se corrió, el manifiesto no se toca.
const papers = [];
for (const name of used) {
  if (name.startsWith("sala-")) papers.push({ name, mean: await grayPaper(path.join(FOLDER, name)) });
}
const gap = ({ mean }) => Math.max(...mean.map((value) => Math.abs(value - PAPER)));
const describe = ({ name, mean }) => `${name}, ${mean.map((value) => value.toFixed(2)).join(" / ")}`;
papers.sort((a, b) => gap(b) - gap(a));
const wrong = papers.filter(({ mean }) => mean.some((value) => Math.abs(Math.round(value) - PAPER) > 1));
if (wrong.length) {
  console.error(`\nEl papel gris no da #777777 ± 1:\n  ${wrong.map(describe).join("\n  ")}`);
  process.exit(1);
}

writeFileSync(MANIFEST, manifestOf({ renders, turn, approach, cable, masks, floor }));

const ours = /^[a-z0-9-]+-\d+\.[0-9a-f]{8}\.(avif|webp)(\.tmp)?$/;
const stale = readdirSync(FOLDER).filter((name) => ours.test(name) && !used.has(name));
for (const name of stale) rmSync(path.join(FOLDER, name));

const bytes = [...used].reduce((sum, name) => sum + statSync(path.join(FOLDER, name)).size, 0);
console.log(`\n${used.size} archivos, ${(bytes / 1048576).toFixed(1).replace(".", ",")} MB. Borrados por viejos: ${stale.length}.`);
if (papers.length) console.log(`Papel gris: el más alejado de ${PAPER} es ${describe(papers[0])}.`);

if (problems.size) {
  console.log(`\nOriginales que faltan (${problems.size}):`);
  for (const [name, problem] of problems) console.log(`  ${name}: ${problem}`);
}
if (pending.length) {
  console.log(`\nSin exportar (${pending.length}): ${pending.join(", ")}`);
  if (options.estricto) process.exitCode = 1;
}
