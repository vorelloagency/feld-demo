"use client";

import type { RefObject } from "react";
import { setHeaderSolid } from "@/components/layout/header-state";
import { fadeInLate } from "@/lib/gsap/fade-in-late";
import { onTimelineRefresh } from "@/lib/gsap/on-timeline-refresh";
import { gsap, ScrollTrigger } from "@/lib/gsap/register";
import { scrollToFocus } from "@/lib/gsap/scroll-to-focus";
import { stickyTravel } from "@/lib/gsap/sticky-travel";
import { useMotion } from "@/lib/gsap/use-motion";
import {
  imageBottom,
  LAST_TURN_FRAME,
  monitorBottom,
  placeFrame,
  zoneBetween,
  zoneInTurn,
  type Zone,
} from "@/lib/media/approach";
import { drawFrame, FrameSequence } from "@/lib/media/frame-sequence";
import { APPROACH, CABLE, TURN } from "@/lib/media/renders.generated";
import { getApproachFrameUrl, getCableFrameUrl, getTurnFrameUrl } from "@/lib/media/renders";

/** Largo de la escena, en centésimos de pantalla. El CSS lo usa para su alto. */
export const OBJECT_LENGTH = 536;

const AT = {
  pullBack: [0, 48],
  turn: [56, 208],
  back: [150, 232],
  approach: [226, 298],
  bay: [298, 305],
  single: 298,
  plug: [306, 384],
  live: 383,
  ports: 440,
} as const;

const HEADER_HEIGHT = 64;

const smooth = (p: number) => p * p * (3 - 2 * p);

/** Concentra el cambio en el medio: entre cuadro y cuadro hay menos doble imagen. */
function settle(position: number) {
  const index = Math.floor(position);
  return index + smooth(gsap.utils.clamp(0, 1, (position - index - 0.15) / 0.7));
}

export function useObjectMotion(root: RefObject<HTMLElement | null>) {
  useMotion(root, (scene) => {
    const part = <T extends HTMLElement>(name: string) => scene.querySelector<T>(`[data-object="${name}"]`)!;
    const [stage, turn, screen, bay] = ["stage", "turn", "screen", "bay"].map((name) => part(name));

    // En un celular alcanza la mitad de resolución. `reach` son los cuadros
    // decodificados a cada lado del actual: unos 30 MB ahí y 95 en escritorio.
    const small = window.matchMedia("(max-width: 47.99rem)").matches;
    const portrait = window.matchMedia("(max-aspect-ratio: 1/1)");
    // De pie, o con poco alto, la lista de puertos no entra junto a «Un solo cable»: toma su lugar.
    const tight = window.matchMedia("(max-aspect-ratio: 1/1), (max-height: 30rem)");
    const turnCanvas = part<HTMLCanvasElement>("turn-canvas");
    const approachCanvas = part<HTMLCanvasElement>("approach-canvas");
    const cableCanvas = part<HTMLCanvasElement>("cable-canvas");
    turnCanvas.width = small ? TURN.smallWidth : TURN.width;
    turnCanvas.height = small ? TURN.smallHeight : TURN.height;
    cableCanvas.width = Math.round((small ? CABLE.smallWidth : CABLE.width) * CABLE.box.width);
    cableCanvas.height = Math.round(((small ? CABLE.smallWidth : CABLE.width) / 1.6) * CABLE.box.height);
    const turnContext = turnCanvas.getContext("2d")!;
    const approachContext = approachCanvas.getContext("2d")!;
    const cableContext = cableCanvas.getContext("2d")!;

    // Las dos secuencias, con decimales: `target` es lo que pide el scroll y `shown`, lo dibujado.
    const target = { view: 0, cable: 0 };
    const shown = { view: 0, cable: 0 };
    const last = { view: -1, cable: -1 };

    const turnZone = zoneInTurn([0, 0, turnCanvas.width, turnCanvas.height]);
    // Las dos puntas del acercamiento y dónde termina la toma de cerca, en píxeles del canvas.
    const path = { from: turnZone, to: turnZone, bottom: 0 };

    /**
     * De pie, la imagen termina antes que la ventana. La columna se apaga entre el borde del
     * monitor y ese final; cuando ahí ya hay solo aluminio, queda el borde de la toma de cerca.
     */
    const fadeStand = (zone: Zone, view: number, progress: number) => {
      const reach = imageBottom(view, zone);
      const end = reach + (path.bottom - reach) * smooth(gsap.utils.clamp(0, 1, progress * 2 - 1));
      const start = Math.min(monitorBottom(zone), end - 1);
      const fade = approachContext.createLinearGradient(0, start, 0, end);
      fade.addColorStop(0, "rgb(0 0 0 / 0)");
      fade.addColorStop(0.5, "rgb(0 0 0 / 0.3)");
      fade.addColorStop(1, "rgb(0 0 0 / 1)");
      approachContext.save();
      approachContext.globalCompositeOperation = "destination-out";
      approachContext.globalAlpha = smooth(gsap.utils.clamp(0, 1, progress / 0.375));
      approachContext.fillStyle = fade;
      approachContext.fillRect(0, start, approachCanvas.width, approachCanvas.height);
      approachContext.restore();
    };
    const drawApproach = () => {
      const progress = (target.view - LAST_TURN_FRAME) / APPROACH.count;
      const zone = zoneBetween(path.from, path.to, progress);
      const view = settle(shown.view);
      drawFrame(approachContext, viewFrames, view, (index) => placeFrame(index, zone));
      if (path.bottom < approachCanvas.height) fadeStand(zone, view, progress);
    };
    const drawView = () => {
      if (target.view <= LAST_TURN_FRAME) {
        drawFrame(turnContext, viewFrames, settle(shown.view), (index) => placeFrame(index, turnZone));
      }
      if (target.view >= LAST_TURN_FRAME) drawApproach();
    };
    const drawCable = () => drawFrame(cableContext, cableFrames, settle(shown.cable));
    const viewFrames = new FrameSequence(
      [
        ...Array.from({ length: TURN.count }, (_, i) => getTurnFrameUrl(i, small)),
        ...Array.from({ length: APPROACH.count }, (_, i) => getApproachFrameUrl(i + 1, small)),
      ],
      small ? 9 : 7,
      () => drawView()
    );
    const cableFrames = new FrameSequence(
      Array.from({ length: CABLE.count }, (_, i) => getCableFrameUrl(i, small)),
      CABLE.count,
      () => drawCable()
    );

    fadeInLate(bay.querySelectorAll("img"));

    // Se empieza a bajar una pantalla y media antes de llegar.
    ScrollTrigger.create({
      trigger: scene,
      start: "top bottom+=150%",
      once: true,
      onEnter: () => {
        viewFrames.load();
        cableFrames.load();
      },
    });

    const box = (element: HTMLElement, scale = 1) => {
      const { left, top, width, height } = getComputedStyle(element);
      const [x, y, w, h] = [left, top, width, height].map((side) => parseFloat(side) * scale);
      return [x, y, w, h] as const;
    };

    /** El canvas del acercamiento ocupa toda la ventana: cambia con ella. */
    const fit = () => {
      const [width, height] = [approachCanvas.clientWidth, approachCanvas.clientHeight];
      // Tan nítido como los cuadros, sin pasar de tres millones de píxeles.
      const density = Math.min(window.devicePixelRatio, 2, Math.sqrt(3e6 / (width * height)));
      approachCanvas.width = Math.round(width * density);
      approachCanvas.height = Math.round(height * density);
      const [left, top, side, bayHeight] = box(bay, density);
      path.from = zoneInTurn(box(turn, density));
      path.to = [left, top, side];
      path.bottom = top + bayHeight;
      drawView();
    };
    fit();

    // Cambia con la ventana: GSAP vuelve a pedir la medida en cada refresh.
    let zoomOut = 1;
    // Al empezar, la pantalla del monitor es más grande que la ventana: se ve
    // solo su gris, el mismo con el que termina la escena anterior.
    const filled = () => {
      const [left, top] = box(turn);
      const [x, y, width, height] = box(screen);
      const scale = 1.05 * Math.max(stage.clientWidth / width, stage.clientHeight / height);
      zoomOut = scale;
      return {
        x: stage.clientWidth / 2 - left - (x + width / 2) * scale,
        y: stage.clientHeight / 2 - top - (y + height / 2) * scale,
        scale,
      };
    };

    /** Cuando deja de moverse, termina de llegar a un cuadro entero. */
    const rest = () => {
      gsap.to(shown, {
        view: Math.round(target.view),
        cable: Math.round(target.cable),
        duration: 0.25,
        ease: "power2.out",
        onUpdate: () => {
          drawView();
          drawCable();
        },
      });
    };
    let restTimer = 0;
    const stopResting = () => {
      window.clearTimeout(restTimer);
      gsap.killTweensOf(shown);
    };

    /** Dibuja lo que pide el scroll. */
    const follow = () => {
      if (target.view === last.view && target.cable === last.cable) return;
      stopResting();
      if (target.view !== last.view) {
        last.view = shown.view = target.view;
        viewFrames.seek(target.view);
        drawView();
      }
      if (target.cable !== last.cable) {
        last.cable = shown.cable = target.cable;
        drawCable();
      }
      // Un temporizador y no el «scrollEnd»: al recargar a mitad de la página no hay scroll.
      restTimer = window.setTimeout(rest, 200);
    };

    const timeline = gsap.timeline({
      defaults: { ease: "none" },
      onUpdate: follow,
      scrollTrigger: {
        trigger: scene,
        start: "top top",
        end: () => `+=${stickyTravel(scene, stage)}`,
        scrub: true,
        invalidateOnRefresh: true,
      },
    });

    const between = (element: gsap.TweenTarget, [from, to]: readonly [number, number], vars: gsap.TweenVars) =>
      timeline.to(element, { ...vars, duration: to - from }, from);

    timeline.fromTo(
      turn,
      { x: () => filled().x, y: () => filled().y, scale: () => filled().scale },
      {
        x: 0,
        y: 0,
        scale: 1,
        duration: AT.pullBack[1] - AT.pullBack[0],
        ease: (p: number) => 1 - (zoomOut ** smooth(1 - p) - 1) / (zoomOut - 1),
      },
      AT.pullBack[0]
    );
    // Es plano: no acompaña el giro.
    timeline.set(screen, { opacity: 0 }, AT.turn[0]);
    between(target, AT.turn, { view: LAST_TURN_FRAME, ease: "sine.inOut" });
    timeline.to(part("back"), { opacity: 1, duration: 14 }, AT.back[0]);
    timeline.to(part("back"), { opacity: 0, duration: 10 }, AT.back[1] - 10);

    // Los dos canvas muestran lo mismo en el cambio: el último cuadro del giro, en el mismo lugar.
    timeline.set(turn, { opacity: 0 }, AT.approach[0]);
    timeline.set(approachCanvas, { opacity: 1 }, AT.approach[0]);
    between(target, AT.approach, { view: LAST_TURN_FRAME + APPROACH.count, ease: smooth });
    // Es la misma cámara que la del último cuadro: al aparecer, solo gana nitidez.
    between(bay, AT.bay, { opacity: 1 });
    timeline.set(approachCanvas, { opacity: 0 }, AT.bay[1]);

    timeline.to(part("single"), { opacity: 1, duration: 10 }, AT.single);
    between(target, AT.plug, { cable: CABLE.count - 1 });
    // Los datos aparecen cuando el cable hace tope, no antes.
    timeline.to(part("live"), { opacity: 1, duration: 5 }, AT.live);

    // De pie no entran los siete puertos: la cámara los recorre.
    const pan = () => {
      const [left, , width] = box(bay);
      return portrait.matches ? stage.clientWidth - width - left : 0;
    };
    timeline.to(part("single"), { opacity: () => (tight.matches ? 0 : 1), duration: 8 }, AT.ports - 6);
    timeline.to(part("ports"), { opacity: 1, duration: 12 }, AT.ports + 2);
    timeline.set(part("ports"), { pointerEvents: "auto" }, AT.ports + 4);
    timeline.to(bay, { x: pan, duration: 54, ease: "sine.inOut" }, AT.ports);
    timeline.set({}, {}, OBJECT_LENGTH);

    const stopRefresh = onTimelineRefresh(() => {
      follow();
      fit();
    });

    const stopFocus = scrollToFocus(part("ports"), timeline.scrollTrigger!, (AT.ports + 40) / OBJECT_LENGTH);

    // Al irse la toma, la lista de puertos pasa por debajo del menú: desde ahí, el menú lleva fondo.
    ScrollTrigger.create({
      trigger: scene,
      start: () => `top top-=${stickyTravel(scene, stage) + part("ports").offsetTop - HEADER_HEIGHT}`,
      onEnter: () => setHeaderSolid(true),
      onLeaveBack: () => setHeaderSolid(false),
    });

    return () => {
      stopResting();
      stopRefresh();
      stopFocus();
      viewFrames.dispose();
      cableFrames.dispose();
      setHeaderSolid(false);
    };
  });
}
