"use client";

import { useRef, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/Button";
import { Choice, Segments } from "@/components/ui/Choice";
import { checks } from "@/content";
import { getAccessoryById, getModelById, getStandById, type StandId } from "@/lib/domain/catalog";
import type { MonitorConfiguration } from "@/lib/domain/configurator";
import { DESK_WIDTHS_CM, computeDeskScene, type DeskScene, type DeskWidthCm } from "@/lib/domain/desk";
import { formatCm, formatUsd } from "@/lib/domain/format";
import { LAPTOP, mmToCm } from "@/lib/domain/product-geometry";
import { canRotate, getDeskInput, type DeskSettings } from "./desk-settings";

const copy = checks.desk;
const WIDTHS = DESK_WIDTHS_CM.map((width) => ({ value: String(width), label: width }));

interface DeskCheckProps {
  config: MonitorConfiguration;
  settings: DeskSettings;
  scene: DeskScene;
  onChange: (settings: DeskSettings) => void;
  /** Cambia la peana por la que gira; la usa cuando se pide vertical con otra. */
  onChooseStand: (standId: StandId) => void;
}

/** «¿Entra en tu mesa?»: los controles y la respuesta en palabras. El dibujo es `DeskStage`. */
export function DeskCheck({ config, settings, scene, onChange, onChooseStand }: DeskCheckProps) {
  const verticalInput = useRef<HTMLInputElement>(null);
  const model = getModelById(config.modelId);
  const hasArm = config.standId === "vesa";
  const rotates = canRotate(config);
  const isVertical = rotates && settings.vertical;
  const accessory = config.accessoryIds.find((id) => id !== "tb5-cable");
  // El dominio dice por qué un modelo no va en vertical cuando se lo piden.
  const { notice } = computeDeskScene({ ...getDeskInput(config, settings), vertical: true });

  function chooseRotatingStand() {
    // El botón desaparece al usarlo: el foco pasa a la casilla que acaba de habilitar.
    flushSync(() => {
      onChooseStand("pro-pivot");
      onChange({ ...settings, vertical: true });
    });
    verticalInput.current?.focus();
  }

  return (
    <section id="mesa" aria-labelledby="mesa-titulo">
      <h2 id="mesa-titulo" className="title mb-4 text-title-3">
        {copy.title}
      </h2>

      <Segments
        legend={copy.width}
        name="ancho-mesa"
        value={String(settings.deskWidthCm)}
        options={WIDTHS}
        onChange={(width) => onChange({ ...settings, deskWidthCm: Number(width) as DeskWidthCm })}
      />

      <div className="mt-4 grid gap-2">
        <Choice
          type="checkbox"
          title={copy.laptop}
          checked={settings.withLaptop}
          onChange={(event) => onChange({ ...settings, withLaptop: event.target.checked })}
        >
          {copy.laptopWidth(formatCm(mmToCm(LAPTOP.widthMm)))}
        </Choice>

        {notice ? (
          <p className="mt-1 text-small text-soft">{notice}</p>
        ) : (
          <Choice
            ref={verticalInput}
            type="checkbox"
            title={copy.vertical}
            checked={isVertical}
            disabled={!rotates}
            onChange={(event) => onChange({ ...settings, vertical: event.target.checked })}
          >
            {rotates ? (
              copy.verticalWidth(formatCm(model.heightCm), formatCm(model.widthCm))
            ) : (
              <span id="mesa-sin-giro">{copy.standDoesNotRotate}</span>
            )}
            {hasArm && ` ${copy.armMustRotate}`}
          </Choice>
        )}

        {!notice && !rotates && (
          <Button
            variant="secondary"
            className="py-2.5"
            aria-describedby="mesa-sin-giro"
            onClick={chooseRotatingStand}
          >
            {copy.changeStand(
              formatUsd(getStandById("pro-pivot").priceUsd - getStandById(config.standId).priceUsd)
            )}
          </Button>
        )}
      </div>

      <div aria-live="polite" className="mt-6">
        <h3 className="data title text-title-2">{scene.headline}</h3>
        <p className="mt-2">{scene.detail}</p>
        <dl className="mt-4">
          {scene.fit === "excede" ? (
            <Row term={copy.missing}>{formatCm(scene.overflowCm)}</Row>
          ) : (
            <Row term={copy.freeSide}>{formatCm(scene.freeSideCm)}</Row>
          )}
          <Row term={copy.screenToEdge}>
            {hasArm ? copy.about(formatCm(Math.round(scene.screenToEdgeCm))) : formatCm(scene.screenToEdgeCm)}
          </Row>
          <Row term={copy.viewingDistance}>
            {copy.range(scene.viewingDistanceCm.min, formatCm(scene.viewingDistanceCm.max))}
          </Row>
        </dl>
      </div>

      {hasArm && <p className="mt-3 text-small text-soft">{copy.armNotShown}</p>}
      {isVertical && accessory && (
        <p className="mt-3 text-small text-soft">{copy.accessoryNotShown(getAccessoryById(accessory).name)}</p>
      )}
    </section>
  );
}

function Row({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-6 border-t border-line py-2.5">
      <dt className="text-soft">{term}</dt>
      <dd className="data shrink-0">{children}</dd>
    </div>
  );
}
