"use client";

import { useRef, type CSSProperties } from "react";
import Link from "next/link";
import { Render } from "@/components/media/Render";
import { home } from "@/content";
import { CABLE, TURN } from "@/lib/media/renders.generated";
import { OBJECT_LENGTH, useObjectMotion } from "./object.motion";
import s from "./object.module.css";

const copy = home.object;
const percent = (fraction: number) => `${fraction * 100}%`;

export function ObjectScene() {
  const root = useRef<HTMLElement>(null);
  useObjectMotion(root);

  return (
    <section
      ref={root}
      className={s.scene}
      style={{ "--length": OBJECT_LENGTH } as CSSProperties}
      aria-label={copy.title}
    >
      <div className={s.stage} data-object="stage">
        <div className={s.turn} data-object="turn">
          <canvas
            data-object="turn-canvas"
            width={TURN.width}
            height={TURN.height}
            className="size-full"
            role="img"
            aria-label={copy.backAlt}
          />
          <span className={s.screen} data-object="screen" />
        </div>

        <canvas className={s.approach} data-object="approach-canvas" aria-hidden="true" />

        <div className={s.bay} data-object="bay">
          <Render id="puertos" alt={copy.portsAlt} sizes="max(100vw, 160vh)" className="size-full" />
          <canvas
            data-object="cable-canvas"
            className={s.cable}
            style={{
              left: percent(CABLE.box.left),
              top: percent(CABLE.box.top),
              width: percent(CABLE.box.width),
              height: percent(CABLE.box.height),
            }}
            aria-hidden="true"
          />
        </div>

        <div className={s.back} data-object="back">
          <Back />
        </div>
        <div className={s.single} data-object="single">
          <Single />
        </div>
        <div className={s.ports} data-object="ports">
          <Ports />
        </div>
      </div>

      <div className={`page ${s.still}`}>
        <div className={s.stillBack}>
          <div>
            <Back />
          </div>
          <Render id="reposo-dorso" alt={copy.backAlt} sizes="(min-width: 48rem) 62vw, 100vw" />
        </div>
        <Render id="puertos-cable" alt={copy.portsAlt} sizes="(min-width: 90rem) 84rem, 100vw" />
        <div>
          <Single />
          <div className="mt-6">
            <Ports />
          </div>
        </div>
      </div>
    </section>
  );
}

function Back() {
  return (
    <>
      <h2 className="title text-title-1">{copy.title}</h2>
      <p className="mt-4 text-lead">{copy.body}</p>
    </>
  );
}

function Single() {
  return (
    <>
      <h3 className="title text-title-1">{copy.cable}</h3>
      <p className="data mt-3 text-lead font-[450]" data-object="live">
        {copy.cableBody}
      </p>
    </>
  );
}

function Ports() {
  return (
    <>
      <ol className={`data ${s.list}`} aria-label={copy.portsLabel}>
        {copy.ports.map((port, index) => (
          <li key={index} className="flex gap-2">
            <span aria-hidden="true">{index + 1}</span>
            {port}
          </li>
        ))}
      </ol>
      <Link href="/configurar#computadora" className="link mt-4 inline-block py-2 font-medium">
        {copy.check}
      </Link>
    </>
  );
}
