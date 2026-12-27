import { useEffect, useRef } from "react";
import s from "./letter-strip.module.css";

const LETTER = "a";
/** A este cuerpo, las medidas de la letra no arrastran el redondeo de uno chico. */
const MEASURE_PX = 1000;

/** La letra justa en su marco: `rows` píxeles de alto y los que salgan de ancho. */
function drawLetter(canvas: HTMLCanvasElement, rows: number, fontFamily: string) {
  const context = canvas.getContext("2d");
  if (!context) return;

  context.font = `${MEASURE_PX}px ${fontFamily}`;
  const box = context.measureText(LETTER);
  const scale = rows / (box.actualBoundingBoxAscent + box.actualBoundingBoxDescent);

  canvas.width = Math.ceil((box.actualBoundingBoxLeft + box.actualBoundingBoxRight) * scale);
  canvas.height = rows;
  // Cambiar el tamaño del canvas también borra la tipografía.
  context.font = `${MEASURE_PX * scale}px ${fontFamily}`;
  context.fillText(LETTER, box.actualBoundingBoxLeft * scale, box.actualBoundingBoxAscent * scale);
}

interface LetterSampleProps {
  /** Alto de la letra, en píxeles de la pantalla que se simula. */
  rows: number;
  label: string;
}

export function LetterSample({ rows, label }: LetterSampleProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let cancelled = false;
    const { fontFamily } = getComputedStyle(canvas);
    const draw = () => {
      if (!cancelled) drawLetter(canvas, rows, fontFamily);
    };
    // Sin esperarla, la primera letra saldría con la tipografía de reemplazo.
    document.fonts.load(`${MEASURE_PX}px ${fontFamily}`, LETTER).then(draw, draw);
    return () => {
      cancelled = true;
    };
  }, [rows]);

  return <canvas ref={ref} role="img" aria-label={label} width={1} height={1} className={s.letter} />;
}
