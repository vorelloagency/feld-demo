import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  imageBottom,
  LAST_TURN_FRAME,
  monitorBottom,
  placeFrame,
  zoneBetween,
  zoneInTurn,
  type Zone,
} from "../approach.ts";
import type { Place } from "../frame-sequence.ts";
import { APPROACH, RENDERS } from "../renders.generated.ts";

const close = (found: Place | Zone, expected: Place | Zone) =>
  found.forEach((value, i) => assert.ok(Math.abs(value - expected[i]!) < 1e-6, `${found} ≠ ${expected}`));

// Cómo quedan en una ventana de 1440 × 900 el giro y la toma de cerca.
const turn: Place = [302.4, 20.16, 1152, 864];
const bay: Zone = [0, 0, 1440];
const LAST = LAST_TURN_FRAME + APPROACH.count;

describe("approach", () => {
  it("has a zone for the last turn frame and one for each approach frame", () => {
    assert.equal(APPROACH.zones.length, APPROACH.count + 1);
  });

  it("starts with the last turn frame exactly where the turn leaves it", () => {
    close(placeFrame(LAST_TURN_FRAME, zoneBetween(zoneInTurn(turn), bay, 0)), turn);
    close(placeFrame(LAST_TURN_FRAME - 3, zoneInTurn(turn)), turn);
  });

  it("ends with the close-up covering its box, and the last frame reaching beyond it", () => {
    const end = zoneBetween(zoneInTurn(turn), bay, 1);
    close(end, bay);
    const [left, top, width, height] = placeFrame(LAST, end);
    const { width: fileWidth, height: fileHeight } = RENDERS.puertos;
    assert.ok(left < 0 && top < 0 && left + width > 1440 && top + height > (1440 * fileHeight) / fileWidth);
  });

  it("moves closer at every step, by the same proportion", () => {
    const from = zoneInTurn(turn);
    const widths = Array.from({ length: 5 }, (_, i) => zoneBetween(from, bay, i / 4)[2]);
    const steps = widths.slice(1).map((width, i) => width / widths[i]!);
    for (const step of steps) assert.ok(step > 1 && Math.abs(step - steps[0]!) < 1e-9);
  });

  it("keeps the subject in place from one frame to the next", () => {
    // El mismo punto de la toma, visto en dos cuadros vecinos, cae en el mismo lugar de la ventana.
    const zone: Zone = [200, 150, 600];
    for (let index = LAST_TURN_FRAME; index < LAST; index++) {
      for (const [place, step] of [index, index + 1].map((i) => [placeFrame(i, zone), i - LAST_TURN_FRAME] as const)) {
        const [x, y, span] = APPROACH.zones[step]!;
        close([place[0] + x * place[2], place[1] + y * place[3], span * place[2]], zone);
      }
    }
  });

  describe("on a phone held upright", () => {
    // Lo mismo, en una ventana de 390 × 844.
    const from = zoneInTurn([-42.9, 159.2, 475.8, 356.85]);
    const to: Zone = [-32.1, 0, 783.2];
    const steps = Array.from({ length: APPROACH.count * 10 + 1 }, (_, i) => {
      const progress = i / (APPROACH.count * 10);
      const zone = zoneBetween(from, to, progress);
      return { zone, bottom: imageBottom(LAST_TURN_FRAME + progress * APPROACH.count, zone) };
    });

    it("knows where each frame ends, without jumps in between", () => {
      const [, top, , height] = placeFrame(LAST, to);
      assert.ok(Math.abs(steps.at(-1)!.bottom - (top + height)) < 1e-6);
      for (const [i, { bottom }] of steps.entries()) {
        if (i > 0) assert.ok(Math.abs(bottom - steps[i - 1]!.bottom) < 6);
      }
    });

    it("always has image down to the end of the close-up", () => {
      const { width, height } = RENDERS.puertos;
      for (const { zone, bottom } of steps) assert.ok(bottom > zone[1] + (zone[2] * height) / width);
    });

    it("starts with the whole monitor in view and ends with nothing but aluminium", () => {
      assert.ok(monitorBottom(steps[0]!.zone) < steps[0]!.bottom);
      assert.ok(monitorBottom(to) > steps.at(-1)!.bottom);
    });
  });
});
