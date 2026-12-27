"use client";

import type { ReactNode } from "react";
import { home } from "@/content";
import { SAMPLES, useLoupe, type Sample } from "./use-loupe";
import s from "./day.module.css";

const copy = home.day;

/**
 * La carta de grises, sus dos muestras y la lupa para medirlas. `children` es la foto.
 * `still` es la versión sin movimiento, con la pregunta arriba.
 */
export function GrayChart({ still = false, children }: { still?: boolean; children: ReactNode }) {
  const { chart, toggle, board, lens, canvas, hex, isOn, readings, onToggle } = useLoupe();
  /** Nombre para la animación, que solo mueve la otra versión. */
  const part = (name: string) => (still ? undefined : name);
  const showsReadings = isOn || SAMPLES.some((name) => readings[name]);

  // Va antes que las muestras: con el teclado se prende la lupa y después se llega a A y a B.
  const question = (
    <div className={still ? undefined : s.question} data-day={part("question")}>
      <h2 className="title text-title-2">{copy.question}</h2>
      <div className={`data mt-2 flex flex-wrap items-center gap-x-6 ${s.measure}`}>
        <button ref={toggle} type="button" onClick={onToggle} className="link cursor-pointer">
          {isOn ? copy.closeLoupe : copy.openLoupe}
        </button>
        <p role="status" className={`flex ${s.readings}`}>
          {showsReadings && SAMPLES.map((name) => <Reading key={name} name={name} color={readings[name]} />)}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {still && question}
      <div className={still ? s.stillChart : s.chart} data-day={part("chart")} {...chart}>
        <div className={still ? undefined : s.layer} data-day={part("chart-image")}>
          {children}
        </div>
        {!still && question}
        {SAMPLES.map((name) => (
          <button
            key={name}
            type="button"
            disabled={!isOn}
            className={`${s.sample} ${s[`sample${name}`]}`}
            data-day={part(name.toLowerCase())}
            data-sample={name}
            aria-label={copy.measure(name)}
          >
            <span className={s.letter}>{name}</span>
          </button>
        ))}
        <div ref={board} className={s.board} data-day={part("loupe")} aria-hidden="true">
          <div ref={lens} className={s.lens}>
            <canvas ref={canvas} />
            <span ref={hex} className="data" />
          </div>
        </div>
      </div>
    </>
  );
}

function Reading({ name, color }: { name: Sample; color?: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span>{name}</span>{" "}
      {color && <span className="size-4" style={{ background: color }} />}
      <span>{color ?? copy.notMeasured}</span>
    </span>
  );
}
