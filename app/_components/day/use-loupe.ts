"use client";

import { useEffect, useRef, useState, type FocusEvent, type MouseEvent, type PointerEvent } from "react";
import { parseRgb, settleColor, toHex, type Rgb } from "@/lib/media/read-color";

export const SAMPLES = ["A", "B"] as const;
export type Sample = (typeof SAMPLES)[number];
export type Readings = Partial<Record<Sample, string>>;

const ZOOM = 8;
/** Con el dedo, la lupa va más arriba: si no, la mano la tapa. Distancia entre el dedo y el aro, en px. */
const LIFT = 32;
/** Cuánto hay que deslizar de costado, en px, para que sea medir y no recorrer la página. */
const SLOP = 10;

interface Point {
  x: number;
  y: number;
}

const contains = (rect: DOMRect, { x, y }: Point) =>
  x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const center = (rect: DOMRect): Point => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });

/** Dónde medir una muestra que se tocó: hacia abajo a la derecha, lejos de su letra. */
const aim = (rect: DOMRect): Point => ({ x: rect.left + rect.width * 0.7, y: rect.top + rect.height * 0.7 });

const paintedColor = (sample: HTMLElement) => parseRgb(getComputedStyle(sample).backgroundColor);

/**
 * Dibuja en la lupa lo que la página muestra alrededor de `point` (la foto, las dos
 * muestras y sus letras) y devuelve el color del centro.
 */
function magnify(canvas: HTMLCanvasElement, image: HTMLImageElement, samples: HTMLElement[], point: Point): Rgb {
  const density = window.devicePixelRatio;
  const size = Math.round(canvas.clientWidth * density);
  // Los dos lados: un canvas nace de 300 × 150, y el ancho puede coincidir de casualidad.
  if (canvas.width !== size || canvas.height !== size) canvas.width = canvas.height = size;

  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  const scale = ZOOM * density;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, size, size);
  context.setTransform(scale, 0, 0, scale, size / 2 - point.x * scale, size / 2 - point.y * scale);
  context.imageSmoothingEnabled = false;

  const photo = image.getBoundingClientRect();
  if (image.complete && image.naturalWidth) {
    context.drawImage(image, photo.left, photo.top, photo.width, photo.height);
  }

  for (const sample of samples) {
    const { left, top, width, height } = sample.getBoundingClientRect();
    context.fillStyle = getComputedStyle(sample).backgroundColor;
    context.fillRect(left, top, width, height);

    const letter = sample.firstElementChild!;
    const { fontWeight, fontSize, fontFamily, color } = getComputedStyle(letter);
    const at = letter.getBoundingClientRect();
    context.font = `${fontWeight} ${fontSize} ${fontFamily}`;
    context.textBaseline = "middle";
    context.fillStyle = color;
    context.fillText(letter.textContent, at.left, at.top + at.height / 2);
  }

  const [red, green, blue] = context.getImageData(size >> 1, size >> 1, 1, 1).data;
  return [red, green, blue];
}

/**
 * La lupa de la carta: se prende y se apaga con un botón, o con Escape. Con el mouse sigue
 * al puntero y, afuera de la carta, espera en el centro. Con el dedo va a donde se toca o
 * se desliza de costado, porque hacia arriba y abajo se recorre la página. Con el teclado,
 * a la muestra que tiene el foco. Se mueve sin pasar por React: el estado es solo si está
 * prendida y lo que se leyó.
 */
export function useLoupe() {
  const chart = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hex = useRef<HTMLSpanElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const pointer = useRef<(Point & { isMouse: boolean; isDragging: boolean }) | null>(null);
  const [isOn, setIsOn] = useState(false);
  const [readings, setReadings] = useState<Readings>({});

  // Safari no fija la dirección del gesto: con la lupa en marcha, un desvío hacia arriba movería la página.
  useEffect(() => {
    const element = chart.current!;
    const holdPage = (event: TouchEvent) => {
      if (pointer.current?.isDragging && event.cancelable) event.preventDefault();
    };
    element.addEventListener("touchmove", holdPage, { passive: false });
    return () => element.removeEventListener("touchmove", holdPage);
  }, []);

  useEffect(() => {
    if (!isOn) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Las muestras dejan de recibir el foco: vuelve al botón.
      if (chart.current!.contains(document.activeElement)) toggle.current!.focus({ preventScroll: true });
      setIsOn(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOn]);

  function measure(point: Point) {
    const image = chart.current!.querySelector("img")!;
    const samples = [...chart.current!.querySelectorAll<HTMLElement>("[data-sample]")];
    const read = magnify(canvas.current!, image, samples, point);
    const sample = samples.find((element) => contains(element.getBoundingClientRect(), point));
    const painted = sample && paintedColor(sample);

    const origin = board.current!.getBoundingClientRect();
    lens.current!.style.translate = `${point.x - origin.left}px ${point.y - origin.top}px`;
    hex.current!.textContent = toHex(settleColor(read, painted));

    if (sample && painted) {
      const name = sample.dataset.sample as Sample;
      const color = toHex(painted);
      setReadings((current) => (current[name] === color ? current : { ...current, [name]: color }));
    }
  }

  /** Si va pegada a la mano o, si no, se desliza hasta su lugar. */
  function follow(isFollowing: boolean) {
    chart.current!.toggleAttribute("data-following", isFollowing);
  }

  function rest() {
    follow(false);
    measure(center(board.current!.getBoundingClientRect()));
  }

  function onToggle() {
    if (!isOn) {
      rest();
      lens.current!.getBoundingClientRect(); // Ya queda en el centro: aparece ahí, sin viajar.
    }
    setIsOn(!isOn);
  }

  function onPointerDown(event: PointerEvent) {
    const isMouse = event.pointerType === "mouse";
    pointer.current = { x: event.clientX, y: event.clientY, isMouse, isDragging: false };
  }

  function onPointerMove(event: PointerEvent) {
    if (!isOn) return;
    const point = { x: event.clientX, y: event.clientY };
    const edges = board.current!.getBoundingClientRect();

    if (event.pointerType === "mouse") {
      if (contains(edges, point)) {
        follow(true);
        measure(point);
      } else if (chart.current!.hasAttribute("data-following")) rest();
      return;
    }

    const start = pointer.current;
    if (!start) return;
    if (!start.isDragging) {
      const [across, along] = [Math.abs(point.x - start.x), Math.abs(point.y - start.y)];
      if (across < SLOP || across < along) return;
      start.isDragging = true;
      follow(true);
    }
    measure({
      x: clamp(point.x, edges.left, edges.right),
      y: clamp(point.y - lens.current!.offsetHeight / 2 - LIFT, edges.top, edges.bottom),
    });
  }

  function onPointerUp(event: PointerEvent) {
    if (event.pointerType !== "mouse") follow(false);
  }

  function onPointerCancel() {
    pointer.current = null;
    follow(false);
  }

  function onPointerLeave(event: PointerEvent) {
    if (isOn && event.pointerType === "mouse") rest();
  }

  function onClick(event: MouseEvent) {
    if (!isOn) return;
    const sample = (event.target as Element).closest("[data-sample]");
    const point = { x: event.clientX, y: event.clientY };
    const isMouse = event.detail > 0 && pointer.current?.isMouse;
    if (sample && !isMouse) measure(aim(sample.getBoundingClientRect()));
    else if (contains(board.current!.getBoundingClientRect(), point)) measure(point);
  }

  function onFocus(event: FocusEvent) {
    if (!isOn || !event.target.matches("[data-sample]:focus-visible")) return;
    measure(aim(event.target.getBoundingClientRect()));
  }

  return {
    isOn,
    readings,
    onToggle,
    toggle,
    board,
    lens,
    canvas,
    hex,
    chart: {
      ref: chart,
      "data-measuring": isOn || undefined,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onPointerLeave,
      onClick,
      onFocus,
    },
  };
}
