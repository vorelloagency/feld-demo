"use client";

import { useRef, type CSSProperties } from "react";
import { ArtRender } from "@/components/media/ArtRender";
import { Render } from "@/components/media/Render";
import { home } from "@/content";
import { FLOOR, SUN_MASKS } from "@/lib/media/renders.generated";
import { DAY_LENGTH, useDayMotion } from "./day.motion";
import { GrayChart } from "./GrayChart";
import s from "./day.module.css";

const PORTRAIT = "(max-aspect-ratio: 1/1)";
const WIDE = "(min-aspect-ratio: 19/10)";
const HOURS = ["manana", "mediodia", "tarde", "noche"] as const;
type Hour = (typeof HOURS)[number];

const copy = home.day;

/** La imagen cubre la ventana; en celulares alcanza con 1.080 px de ancho y pesa la mitad. */
function Room({ hour, priority }: { hour: Hour; priority?: boolean }) {
  return (
    <ArtRender
      sources={[
        { id: `sala-v-${hour}`, media: PORTRAIT, sizes: "max(60vw, 41vh)" },
        { id: `sala-ancha-${hour}`, media: WIDE, sizes: "max(100vw, 238vh)" },
      ]}
      fallback={{ id: `sala-${hour}`, sizes: "max(100vw, 160vh)" }}
      alt={priority ? copy.hours[hour].alt : ""}
      priority={priority}
      className="size-full"
    />
  );
}

function TitleText() {
  return copy.title.map((phrase) => (
    <span key={phrase} className={s.phrase}>
      {phrase}{" "}
    </span>
  ));
}

export function DayScene() {
  const root = useRef<HTMLElement>(null);
  useDayMotion(root);

  return (
    <section
      ref={root}
      className={s.scene}
      style={{ "--length": DAY_LENGTH } as CSSProperties}
      data-ink="dark"
      aria-labelledby="titulo"
    >
      <div className={s.stage} data-day="stage">
        <div className={s.room} data-day="room">
          {HOURS.map((hour) => (
            <div key={hour} className={s.layer} style={{ "--floor": FLOOR[hour] } as CSSProperties} data-day={hour}>
              <Room hour={hour} priority={hour === "manana"} />
            </div>
          ))}
          <span className={s.region} data-day="region" />

          <div className={s.frame}>
            <h1 id="titulo" className={`title ${s.title}`}>
              <TitleText />
            </h1>
            <div
              className={s.sun}
              style={
                {
                  "--sun-landscape": `url(${SUN_MASKS.landscape})`,
                  "--sun-portrait": `url(${SUN_MASKS.portrait})`,
                } as CSSProperties
              }
              aria-hidden="true"
            >
              <p className={`title ${s.title}`}>
                <TitleText />
              </p>
            </div>
            <div className={`data ${s.reading}`} data-day="reading" aria-hidden="true">
              <span>
                <span data-day="clock">{copy.hours.manana.time}</span> {copy.clockLabel}
              </span>
              <span>
                {copy.reference} {copy.referenceLabel}
              </span>
            </div>
          </div>
        </div>

        <GrayChart>
          <ArtRender
            sources={[
              { id: "carta-v", media: PORTRAIT, sizes: "max(80vw, 37vh)" },
              { id: "carta-ancha", media: WIDE, sizes: "max(100vw, 238vh)" },
            ]}
            fallback={{ id: "carta", sizes: "max(100vw, 160vh)" }}
            alt={copy.chartAlt}
            className="size-full"
          />
        </GrayChart>

        <div className={s.answer}>
          <div className={s.joined} data-day="joined">
            <div className={s.flood} data-day="flood" />
          </div>
          <Lesson />
        </div>
      </div>

      <p className="sr-only">{copy.spoken}</p>

      <div className={s.still}>
        <ul className={s.hours}>
          {HOURS.slice(1).map((hour) => (
            <li key={hour}>
              <Render id={`sala-${hour}`} alt={copy.hours[hour].alt} sizes="(min-width: 48rem) 33vw, 100vw" />
              <p className="data text-small">{copy.hours[hour].time}</p>
            </li>
          ))}
        </ul>
        <div className="page py-20">
          <GrayChart still>
            <Render id="carta" alt={copy.chartAlt} sizes="(min-width: 90rem) 84rem, 100vw" />
          </GrayChart>
        </div>
        <div className={s.stillAnswer}>
          <div className={s.joined}>
            <span className={s.half} />
            <span className={s.half} />
          </div>
          <Lesson />
        </div>
      </div>
    </section>
  );
}

function Lesson() {
  return (
    <div className={s.lesson} data-day="lesson">
      <p className="data text-lead">{copy.answer}</p>
      <h2 className="title text-title-1">
        {copy.lesson.map((sentence) => (
          <span key={sentence} className="block">
            {sentence}
          </span>
        ))}
      </h2>
      <p className="data">{copy.proof}</p>
    </div>
  );
}
