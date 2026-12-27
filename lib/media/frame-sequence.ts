/**
 * Secuencia de imágenes para dibujar en un canvas siguiendo el scroll.
 *
 * Los archivos se bajan comprimidos y se decodifican fuera del hilo principal,
 * solo alrededor del cuadro actual: `reach` pone el techo de memoria. Si el
 * cuadro pedido todavía no está, se usa el más cercano; nunca queda vacío.
 */
export class FrameSequence {
  private readonly urls: readonly string[];
  private readonly reach: number;
  private readonly onChange: () => void;
  private readonly blobs: (Blob | undefined)[];
  private readonly frames: (ImageBitmap | undefined)[];
  private readonly pending = new Set<number>();
  private readonly aborter = new AbortController();
  private center = 0;
  private started = false;

  constructor(urls: readonly string[], reach: number, onChange: () => void) {
    this.urls = urls;
    this.reach = reach;
    this.onChange = onChange;
    this.blobs = new Array(urls.length);
    this.frames = new Array(urls.length);
  }

  /** Primero las puntas y el medio, después los huecos: enseguida hay algo que mostrar. */
  load() {
    if (this.started) return;
    this.started = true;
    const last = this.urls.length - 1;
    const order = new Set([0, last]);
    for (let step = Math.ceil(last / 2); order.size <= last; step = Math.max(1, Math.floor(step / 2))) {
      for (let i = 0; i <= last; i += step) order.add(i);
    }
    const queue = [...order];
    const worker = async () => {
      for (let i = queue.shift(); i !== undefined; i = queue.shift()) await this.fetchFrame(i);
    };
    void Promise.all(Array.from({ length: 4 }, worker));
  }

  private async fetchFrame(index: number) {
    try {
      const response = await fetch(this.urls[index], { signal: this.aborter.signal, priority: "low" });
      if (!response.ok) return;
      this.blobs[index] = await response.blob();
      if (this.isNear(index)) await this.decode(index);
    } catch {
      // Cancelada, o sin red: queda el cuadro más cercano.
    }
  }

  private isNear(index: number) {
    return Math.abs(index - this.center) <= this.reach;
  }

  private async decode(index: number) {
    const blob = this.blobs[index];
    if (!blob || this.frames[index] || this.pending.has(index)) return;
    this.pending.add(index);
    try {
      const frame = await createImageBitmap(blob);
      if (this.aborter.signal.aborted || !this.isNear(index)) frame.close();
      else {
        this.frames[index] = frame;
        this.onChange();
      }
    } finally {
      this.pending.delete(index);
    }
  }

  /** Avisa por dónde va el scroll: decodifica cerca y libera lejos. */
  seek(position: number) {
    this.center = position;
    for (let i = 0; i < this.urls.length; i++) {
      if (this.isNear(i)) void this.decode(i);
      else {
        this.frames[i]?.close();
        this.frames[i] = undefined;
      }
    }
  }

  /** El cuadro pedido o el más cercano que ya esté listo, con su número. */
  nearest(index: number): { index: number; image: ImageBitmap } | undefined {
    for (let d = 0; d < this.urls.length; d++) {
      for (const near of [index - d, index + d]) {
        const image = this.frames[near];
        if (image) return { index: near, image };
      }
    }
  }

  dispose() {
    this.aborter.abort();
    this.frames.forEach((frame) => frame?.close());
    this.frames.fill(undefined);
  }
}

/** Lugar de un cuadro en el canvas: izquierda, arriba, ancho y alto. */
export type Place = readonly [left: number, top: number, width: number, height: number];

/**
 * Dibuja `position` mezclando los dos cuadros vecinos, también en la transparencia.
 * `place` dice dónde va cada cuadro; si falta, todos ocupan el canvas entero.
 */
export function drawFrame(
  context: CanvasRenderingContext2D,
  sequence: Pick<FrameSequence, "nearest">,
  position: number,
  place?: (index: number) => Place
) {
  const index = Math.floor(position);
  const [from, to] = [sequence.nearest(index), sequence.nearest(index + 1)];
  if (!from || !to) return;
  const { width, height } = context.canvas;
  const draw = (frame: typeof from, alpha: number) => {
    context.globalAlpha = alpha;
    context.drawImage(frame.image, ...(place?.(frame.index) ?? [0, 0, width, height]));
  };

  context.clearRect(0, 0, width, height);
  if (from.index === index && to.index === index + 1) {
    // Sumados, y no uno encima del otro: así la mezcla es exacta también donde hay transparencia.
    context.globalCompositeOperation = "lighter";
    draw(from, 1 - (position - index));
    draw(to, position - index);
  } else {
    // Todavía faltan cuadros: mezclar dos que no son vecinos mostraría dos monitores.
    context.globalCompositeOperation = "source-over";
    draw(position - index < 0.5 ? from : to, 1);
  }
  context.globalCompositeOperation = "source-over";
  context.globalAlpha = 1;
}
