import type { CSSProperties } from "react";
import { Render } from "@/components/media/Render";
import { TravelingShot } from "@/components/media/TravelingShot";
import { Segments } from "@/components/ui/Choice";
import { configure } from "@/content";
import type { MonitorConfiguration } from "@/lib/domain/configurator";
import type { DeskScene } from "@/lib/domain/desk";
import { RENDERS, type RenderFile } from "@/lib/media/renders.generated";
import type { DeskSettings } from "./checks/desk-settings";
import { DeskStage } from "./checks/DeskStage";
import { Crossfade } from "./Crossfade";
import {
  describeConfiguration,
  getStageImages,
  getStageKey,
  type ImageView,
  type StageView,
} from "./stage-views";
import s from "./stage.module.css";

const copy = configure.stage;
const VIEWS = (Object.keys(copy.views) as StageView[]).map((value) => ({ value, label: copy.views[value] }));

/** Los milímetros que entran a lo ancho. Repite el valor de `--mm` en `stage.module.css`. */
const WIDTH_MM = 1040;

interface StageProps {
  config: MonitorConfiguration;
  view: StageView;
  desk: DeskSettings;
  scene: DeskScene;
  onViewChange: (view: StageView) => void;
}

/** Lo que se está configurando, siempre a la vista. */
export function Stage({ config, view, desk, scene, onViewChange }: StageProps) {
  return (
    <div className={s.stage}>
      <Crossfade id={getStageKey(config, view)}>
        {view === "mesa" ? (
          <DeskStage config={config} settings={desk} scene={scene} />
        ) : (
          <Product config={config} view={view} />
        )}
      </Crossfade>
      <Segments
        legend={copy.legend}
        hideLegend
        name="vista"
        value={view}
        options={VIEWS}
        onChange={onViewChange}
        className={s.views}
      />
    </div>
  );
}

function Product({ config, view }: { config: MonitorConfiguration; view: ImageView }) {
  const { base, layers } = getStageImages(config, view);
  const { frame }: RenderFile = RENDERS[base];
  const alt = describeConfiguration(config, view);

  // Sin medidas, la toma es un primer plano: va pegada a la esquina donde se corta.
  if (!frame) {
    return (
      <figure className={s.closeUp}>
        <figcaption className={s.caption}>{copy.caption[config.glassId]}</figcaption>
        <Render id={base} alt={alt} sizes="(min-width: 64rem) 60vw, 100vw" priority className={s.corner} />
      </figure>
    );
  }

  const share = frame.widthMm / WIDTH_MM;
  const sizes = `(min-width: 64rem) ${Math.ceil(share * 60)}vw, ${Math.ceil(share * 100)}vw`;

  const box = {
    className: s.shot,
    style: { "--frame": frame.widthMm, "--from": frame.bottomMm } as CSSProperties,
    children: [base, ...layers].map((id, index) => (
      <Render
        key={id}
        id={id}
        alt={index === 0 ? alt : ""}
        sizes={sizes}
        priority
        className={index === 0 ? "w-full" : "absolute inset-0 size-full"}
      />
    )),
  };

  return (
    <div className={s.product}>
      {/* De atrás no viaja: ninguna otra página la muestra, y dos capas pueden compartir la toma. */}
      {view === "frente" ? <TravelingShot id={base} {...box} /> : <div {...box} />}
    </div>
  );
}
