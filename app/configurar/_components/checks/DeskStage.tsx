import type { CSSProperties } from "react";
import { Render } from "@/components/media/Render";
import { checks } from "@/content";
import { getAccessoryById, getModelById } from "@/lib/domain/catalog";
import type { MonitorConfiguration } from "@/lib/domain/configurator";
import { computeDeskScene, type DeskScene } from "@/lib/domain/desk";
import { formatCm } from "@/lib/domain/format";
import { LAPTOP } from "@/lib/domain/product-geometry";
import { getFrontShot, getVerticalShot, type FrontShot } from "@/lib/media/product-shots";
import { RENDERS } from "@/lib/media/renders.generated";
import type { DeskSettings } from "./desk-settings";
import s from "./desk-stage.module.css";

const copy = checks.stage;

/** La mesa más ancha, con todo encima: fija la escala, así una más chica se ve más chica. */
const widest = computeDeskScene({
  modelId: "feld-32-ref",
  deskWidthCm: 180,
  withLaptop: true,
  vertical: true,
  mount: "stand",
});
const WIDTH_MM = widest.frame.widthMm;
const TOP_MM = widest.frame.bottomMm + widest.frame.heightMm;
/** La cota del ancho va 75 mm por debajo del canto, y ahí termina la vista. */
const BOTTOM_MM = widest.deskTop[2].zMm - widest.deskThicknessMm - 75;
const VIEW_BOX = `${-WIDTH_MM / 2} ${-TOP_MM} ${WIDTH_MM} ${TOP_MM - BOTTOM_MM}`;
/** Por encima de la notebook abierta. */
const OVERFLOW_Z_MM = 260;
const TICK_MM = 18;

const percent = (mm: number) => `${(mm / WIDTH_MM) * 100}%`;
/** En porcentaje, para que achicar la ventana no dispare la transición. */
const moveTo = (xMm: number): CSSProperties => ({ transform: `translateX(${percent(xMm)})` });
const isVertical = ({ monitor }: DeskScene) => monitor.heightMm > monitor.widthMm;

interface DeskStageProps {
  config: MonitorConfiguration;
  settings: DeskSettings;
  scene: DeskScene;
}

/** La vista «Tu mesa»: los mismos renders del resto del sitio, de frente y a escala. */
export function DeskStage({ config, settings, scene }: DeskStageProps) {
  const { monitor, laptop, deskTop } = scene;
  const deskMm = settings.deskWidthCm * 10;
  const overflowMm = scene.overflowCm * 10;
  const front = deskTop[2];
  const horizontalShot = getFrontShot(config);
  const verticalShot = getVerticalShot(config);
  // Si no entra, queda a ras a la izquierda: lo que falta se ve entero de un solo lado.
  const offsetMm = overflowMm / 2;
  // Sin notebook, la imagen espera invisible al lado del monitor: entra y sale sin parpadear.
  const laptopXMm = laptop ? laptop.centerXMm : (monitor.widthMm + LAPTOP.widthMm) / 2;

  return (
    <div role="img" aria-label={describeScene(config, settings, scene)} className={s.stage}>
      <div
        aria-hidden="true"
        className={s.scene}
        style={{ "--width": WIDTH_MM, "--height": TOP_MM - BOTTOM_MM, "--bottom": BOTTOM_MM } as CSSProperties}
      >
        <svg viewBox={VIEW_BOX} className={s.layer}>
          {/* Dibujada para una mesa de 1 mm: el ancho se aplica al final, para poder animarlo. */}
          <g className={s.desk} style={{ transform: `scaleX(${deskMm})` }}>
            <polygon points={deskTop.map(({ xMm, zMm }) => `${xMm / deskMm},${-zMm}`).join(" ")} />
            <rect
              x={-front.xMm / deskMm}
              y={-front.zMm}
              width={(2 * front.xMm) / deskMm}
              height={scene.deskThicknessMm}
            />
          </g>
        </svg>

        <div className={s.object} style={moveTo(monitor.centerXMm + offsetMm)}>
          <Shot id={horizontalShot} isVisible={!isVertical(scene)} />
          {verticalShot && <Shot id={verticalShot} isVisible={isVertical(scene)} />}
        </div>
        <div className={s.object} style={moveTo(laptopXMm + offsetMm)}>
          <Shot id="notebook" isVisible={laptop !== null} />
        </div>

        <Line fromMm={-front.xMm} toMm={front.xMm} zMm={BOTTOM_MM} />
        <span className={`data ${s.number} ${s.deskWidth}`}>{formatCm(settings.deskWidthCm)}</span>
        {scene.fit === "excede" ? (
          <SideDimension side="right" fromMm={deskMm / 2} lengthCm={scene.overflowCm} zMm={OVERFLOW_Z_MM} />
        ) : (
          <>
            <SideDimension side="left" fromMm={scene.usedWidthCm * 5} lengthCm={scene.freeSideCm} zMm={0} />
            <SideDimension side="right" fromMm={scene.usedWidthCm * 5} lengthCm={scene.freeSideCm} zMm={0} />
          </>
        )}
      </div>
    </div>
  );
}

function Shot({ id, isVisible }: { id: FrontShot | "notebook"; isVisible: boolean }) {
  const { widthMm, bottomMm } = RENDERS[id].frame;
  const share = widthMm / WIDTH_MM;
  return (
    <div
      data-visible={isVisible}
      className={s.shot}
      style={{ "--frame": widthMm, "--from": bottomMm } as CSSProperties}
    >
      {/* Con `priority` también se baja la que no se ve: al girar el monitor ya está lista. */}
      <Render
        id={id}
        alt=""
        priority
        sizes={`(min-width: 64rem) ${Math.ceil(share * 60)}vw, ${Math.ceil(share * 100)}vw`}
      />
    </div>
  );
}

/** Línea de cota con topes. Si va por encima de la mesa, el primer tope baja hasta ella. */
function Line({ fromMm, toMm, zMm }: { fromMm: number; toMm: number; zMm: number }) {
  return (
    <svg viewBox={VIEW_BOX} className={s.layer}>
      <path
        className={s.line}
        d={`M0 ${Math.max(zMm, TICK_MM)}V${-TICK_MM}M1 ${TICK_MM}V${-TICK_MM}M0 0H1`}
        style={{ transform: `translate(${fromMm}px, ${-zMm}px) scaleX(${toMm - fromMm})` }}
      />
    </svg>
  );
}

interface SideDimensionProps {
  side: "left" | "right";
  /** Distancia del centro de la mesa al punto donde arranca. */
  fromMm: number;
  lengthCm: number;
  zMm: number;
}

function SideDimension({ side, fromMm, lengthCm, zMm }: SideDimensionProps) {
  const sign = side === "left" ? -1 : 1;
  const lengthMm = lengthCm * 10;
  return (
    <>
      <Line fromMm={sign * fromMm} toMm={sign * (fromMm + lengthMm)} zMm={zMm} />
      <div className={s.edge} style={{ ...moveTo(sign * fromMm), "--z": zMm } as CSSProperties}>
        <span className={`data ${s.number} ${s[side]}`} style={{ width: percent(lengthMm) }}>
          {formatCm(lengthCm)}
        </span>
      </div>
    </>
  );
}

/** La imagen en una frase, para quien no la ve. */
function describeScene(config: MonitorConfiguration, { deskWidthCm }: DeskSettings, scene: DeskScene): string {
  const { name } = getModelById(config.modelId);
  const accessory = config.accessoryIds.find((id) => id !== "tb5-cable");
  const parts: string[] = [config.standId === "vesa" ? copy.arm : copy.stand];
  if (accessory && !isVertical(scene)) parts.push(getAccessoryById(accessory).name);
  if (scene.laptop) parts.push(copy.laptop);

  return copy.describe(
    isVertical(scene) ? `${name} ${copy.vertical}` : name,
    parts,
    formatCm(deskWidthCm),
    scene.fit === "excede" ? copy.missing(formatCm(scene.overflowCm)) : copy.free(formatCm(scene.freeSideCm))
  );
}
