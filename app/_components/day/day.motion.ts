"use client";

import type { RefObject } from "react";
import { setHeaderTone } from "@/components/layout/header-state";
import { fadeInLate } from "@/lib/gsap/fade-in-late";
import { onTimelineRefresh } from "@/lib/gsap/on-timeline-refresh";
import { gsap } from "@/lib/gsap/register";
import { scrollToFocus } from "@/lib/gsap/scroll-to-focus";
import { stickyTravel } from "@/lib/gsap/sticky-travel";
import { useMotion } from "@/lib/gsap/use-motion";

/** Largo de la escena, en centésimos de pantalla. El CSS lo usa para su alto. */
export const DAY_LENGTH = 706;

/** Cuándo pasa cada cosa, en la misma unidad. */
const AT = {
  reading: 5,
  noon: [16, 78],
  evening: [92, 154],
  night: [172, 234],
  dawn: [256, 312],
  dim: [276, 304],
  zoom: [318, 402],
  question: 402, // y una pausa larga, para poder medir con la lupa
  lightsOff: [478, 520],
  join: [532, 578],
  lesson: [578, 650],
  flood: [660, 698],
} as const;

/** El reloj no se detiene nunca: [momento, minutos desde las 0:00]. */
const CLOCK = [
  [0, 490],
  [AT.noon[1], 740],
  [AT.evening[0], 770],
  [AT.evening[1], 1150],
  [AT.night[0], 1170],
  [AT.night[1], 1325],
  [AT.dawn[0], 1350],
  [AT.dawn[1], 1930],
] as const;

/** Siempre cinco caracteres: así el texto de al lado no se corre. */
const formatTime = (minutes: number) => {
  const rounded = (Math.round(minutes / 5) * 5) % 1440;
  return [Math.floor(rounded / 60), rounded % 60].map((part) => String(part).padStart(2, "0")).join(":");
};

const lerp = ([from, to]: readonly [number, number], t: number) => from + (to - from) * t;
const smooth = (p: number) => p * p * (3 - 2 * p);

/** Medidas de una caja tal como la dejó el CSS, sin las transformaciones de GSAP. */
function box(element: HTMLElement) {
  const style = getComputedStyle(element);
  return {
    left: parseFloat(style.left),
    top: parseFloat(style.top),
    width: parseFloat(style.width),
    height: parseFloat(style.height),
  };
}

export function useDayMotion(root: RefObject<HTMLElement | null>) {
  useMotion(root, (scene) => {
    const part = (name: string) => scene.querySelector<HTMLElement>(`[data-day="${name}"]`)!;
    const [stage, room, region, chart, question, loupe, clock, a, b, joined, flood] = [
      "stage", "room", "region", "chart", "question", "loupe", "clock", "a", "b", "joined", "flood",
    ].map(part);

    const portrait = window.matchMedia("(max-aspect-ratio: 1/1)");

    // Todas menos la de la mañana, que ya está a la vista.
    fadeInLate(stage.querySelectorAll<HTMLImageElement>(`img:not([fetchpriority="high"])`));

    // El acercamiento: la habitación crece hasta que `region` ocupa el lugar de
    // `chart`, y `chart` parte de `region`. Las dos van con la misma curva, así
    // que son la misma imagen en todo momento.
    let zoom = 1;
    const camera = () => {
      const [r, g, c] = [room, region, chart].map(box);
      zoom = c.width / g.width;
      return {
        roomX: c.left - r.left - g.left * zoom,
        roomY: c.top - r.top - g.top * zoom,
        chartX: r.left + g.left - c.left,
        chartY: r.top + g.top - c.top,
        zoom,
      };
    };
    const cameraEase = (p: number) => (zoom ** smooth(p) - 1) / (zoom - 1);

    /** Desplazamiento y escala que llevan una muestra a su mitad del bloque unido. */
    const half = (sample: HTMLElement, side: 0 | 1) => {
      const stageRect = stage.getBoundingClientRect();
      const target = joined.getBoundingClientRect();
      const size = target.height;
      const [s, c] = [sample, chart].map(box);
      return {
        x: target.left - stageRect.left + size * (side + 0.5) - (c.left + s.left),
        y: target.top - stageRect.top + size / 2 - (c.top + s.top),
        // Un píxel de más: que no quede un filo entre las dos.
        scale: (size + 1) / s.width,
      };
    };

    const cover = () => {
      const s = stage.getBoundingClientRect();
      const j = joined.getBoundingClientRect();
      const reach = (start: number, length: number, total: number) =>
        (2 * Math.max(start + length / 2, total - start - length / 2)) / length;
      return 1.02 * Math.max(reach(j.left - s.left, j.width, s.width), reach(j.top - s.top, j.height, s.height));
    };

    const inkAt = (time: number) => {
      // Los cambios caen donde la pared pasa por el gris medio: antes conviene
      // una tinta y después, la otra. No siguen al scroll, así nadie puede
      // quedar detenido en un tono intermedio que no se lea.
      if (time < lerp(AT.evening, 0.66)) return "dark";
      if (time < lerp(AT.night, 0.4)) return "split";
      if (time < lerp(AT.dawn, portrait.matches ? 0.76 : 0.57)) return "light";
      return "dark";
    };

    const update = () => {
      const time = timeline.time();
      const text = formatTime(now.minutes);
      if (clock.textContent !== text) clock.textContent = text;
      const ink = inkAt(time);
      if (scene.dataset.ink !== ink) scene.dataset.ink = ink;
      const lightsOut = time > lerp(AT.lightsOff, 0.55) && time < lerp(AT.flood, 0.8);
      setHeaderTone(ink !== "dark" || lightsOut ? "light" : "dark");
    };

    const now = { minutes: CLOCK[0][1] as number };
    const timeline = gsap.timeline({
      defaults: { ease: "none" },
      onUpdate: update,
      scrollTrigger: {
        trigger: scene,
        start: "top top",
        end: () => `+=${stickyTravel(scene, stage)}`,
        scrub: true,
        invalidateOnRefresh: true,
      },
    });

    const between = (target: gsap.TweenTarget, [from, to]: readonly [number, number], vars: gsap.TweenVars) =>
      timeline.to(target, { ...vars, duration: to - from }, from);

    CLOCK.slice(1).forEach(([time, minutes], index) => {
      between(now, [CLOCK[index][0], time], { minutes });
    });

    // Acto 2. Cada hora se funde encima de la anterior; al llegar la noche, las
    // de abajo se retiran y al apagarla queda otra vez la mañana.
    timeline.to(part("reading"), { opacity: 1, duration: 10 }, AT.reading);
    between(part("mediodia"), AT.noon, { opacity: 1 });
    between(part("tarde"), AT.evening, { opacity: 1 });
    between(part("noche"), AT.night, { opacity: 1 });
    timeline.set([part("mediodia"), part("tarde")], { opacity: 0 }, AT.night[1]);
    between(part("noche"), AT.dawn, { opacity: 0 });
    timeline.to(part("reading"), { opacity: 0, duration: 8 }, AT.zoom[0] - 4);

    // Mientras la pared pasa por el gris medio, un texto tan chico no se lee en ninguna tinta.
    timeline.to(part("reading"), { opacity: 0, duration: 6 }, AT.dim[0]);
    timeline.to(part("reading"), { opacity: 1, duration: 4 }, AT.dim[1]);

    // Acto 3. La carta. Detrás queda negro para cuando se apague.
    timeline.set(stage, { backgroundColor: "#000" }, AT.zoom[0]);
    timeline.to(chart, { opacity: 1, duration: 6 }, AT.zoom[0]);
    between(room, AT.zoom, {
      x: () => camera().roomX,
      y: () => camera().roomY,
      scale: () => camera().zoom,
      ease: cameraEase,
    });
    timeline.fromTo(
      chart,
      { x: () => camera().chartX, y: () => camera().chartY, scale: () => 1 / camera().zoom },
      { x: 0, y: 0, scale: 1, duration: AT.zoom[1] - AT.zoom[0], ease: cameraEase },
      AT.zoom[0]
    );
    // Con `opacity` y no `visibility`: lo que sale de cuadro se puede seguir leyendo.
    timeline.set(room, { opacity: 0 }, AT.zoom[1]);
    timeline.to([question, loupe], { opacity: 1, duration: 10 }, AT.question);
    timeline.set(chart, { pointerEvents: "auto" }, AT.question + 2);

    timeline.to([question, loupe], { opacity: 0, duration: 8 }, AT.lightsOff[0] - 4);
    timeline.set(chart, { pointerEvents: "none" }, AT.lightsOff[0]);
    between(part("chart-image"), AT.lightsOff, { opacity: 0 });
    timeline.to(scene.querySelectorAll(`[data-day="a"] > *, [data-day="b"] > *`), { opacity: 0, duration: 8 }, AT.join[0] - 6);
    ([a, b] as const).forEach((sample, side) => {
      between(sample, AT.join, {
        x: () => half(sample, side as 0 | 1).x,
        y: () => half(sample, side as 0 | 1).y,
        scale: () => half(sample, side as 0 | 1).scale,
        ease: "power2.inOut",
      });
    });
    // Ya juntas son una sola caja, con los bordes parejos.
    timeline.set(flood, { opacity: 1 }, AT.join[1]);
    timeline.set([a, b], { opacity: 0 }, AT.join[1]);
    timeline.to(part("lesson"), { opacity: 1, duration: 12 }, AT.lesson[0]);
    timeline.set(part("lesson"), { pointerEvents: "auto" }, AT.lesson[0]); // para poder seleccionar el texto
    // Se va antes de que llegue el gris: el texto chico en blanco ahí no se lee bien.
    timeline.to(part("lesson"), { opacity: 0, duration: 12 }, AT.lesson[1]);

    // El gris llena la ventana; la escena del objeto retrocede y era la pantalla del monitor.
    between(flood, AT.flood, { scale: cover, ease: "power2.in" });
    timeline.set(stage, { opacity: 0, pointerEvents: "none" }, DAY_LENGTH - 0.01);
    timeline.set({}, {}, DAY_LENGTH);

    const stopRefresh = onTimelineRefresh(update);
    const stopFocus = scrollToFocus(chart, timeline.scrollTrigger!, (AT.question + 16) / DAY_LENGTH, question);

    return () => {
      stopRefresh();
      stopFocus();
      scene.dataset.ink = "dark";
      setHeaderTone("dark");
    };
  });
}
