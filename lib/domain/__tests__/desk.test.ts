import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MODELS, getIncompatibilityReason } from "../catalog.ts";
import {
  DESK_DEPTH_CM,
  DESK_WIDTHS_CM,
  computeDeskScene,
  getFitLevel,
  type DeskInput,
} from "../desk.ts";
import { LAPTOP, STAND, getProductDimensions } from "../product-geometry.ts";

const plain = (text: string) => text.replaceAll("\u00a0", " ");

const BASE: DeskInput = {
  modelId: "feld-32-ref",
  deskWidthCm: 140,
  withLaptop: false,
  vertical: false,
  mount: "stand",
};
const scene = (change: Partial<DeskInput> = {}) => computeDeskScene({ ...BASE, ...change });

const everyInput: DeskInput[] = MODELS.flatMap(({ id }) =>
  DESK_WIDTHS_CM.flatMap((deskWidthCm) =>
    [false, true].flatMap((withLaptop) =>
      [false, true].flatMap((vertical) =>
        (["stand", "arm"] as const).map((mount) => ({
          modelId: id,
          deskWidthCm,
          withLaptop,
          vertical,
          mount,
        }))
      )
    )
  )
);

const near = (actual: number, expected: number, message?: string) =>
  assert.ok(Math.abs(actual - expected) < 1e-6, `${message ?? ""} ${actual} ≠ ${expected}`);

describe("desk fit", () => {
  it("draws the line at the desk edge and at ten free centimetres per side", () => {
    assert.equal(getFitLevel(1200.1, 1200), "excede");
    assert.equal(getFitLevel(1200, 1200), "justo");
    assert.equal(getFitLevel(1000.1, 1200), "justo");
    assert.equal(getFitLevel(1000, 1200), "holgado");
  });

  it("answers the three levels with the centimetres that are left or missing", () => {
    const roomy = scene({ modelId: "feld-27", deskWidthCm: 120, withLaptop: true });
    assert.deepEqual(
      [roomy.fit, roomy.usedWidthCm, roomy.freeSideCm, roomy.overflowCm],
      ["holgado", 98.5, 10.8, 0]
    );
    assert.equal(plain(roomy.headline), "Entra cómodo: quedan 10,8 cm a cada lado");

    const tight = scene({ modelId: "feld-32-ref", deskWidthCm: 120, withLaptop: true });
    assert.deepEqual(
      [tight.fit, tight.usedWidthCm, tight.freeSideCm, tight.overflowCm],
      ["justo", 108.5, 5.7, 0]
    );
    assert.equal(plain(tight.headline), "Entra justo: quedan 5,7 cm a cada lado");

    const over = scene({ modelId: "feld-38-wide", deskWidthCm: 120, withLaptop: true });
    assert.deepEqual(
      [over.fit, over.usedWidthCm, over.freeSideCm, over.overflowCm],
      ["excede", 127.7, 0, 7.7]
    );
    assert.equal(plain(over.headline), "No entra: faltan 7,7 cm de mesa");
    assert.match(over.detail, /^Sin la notebook al lado, entra\. /);
  });

  it("fits every monitor on its own, so the laptop is the only thing to move", () => {
    for (const input of everyInput) {
      const { fit } = computeDeskScene({ ...input, withLaptop: false });
      assert.notEqual(fit, "excede", `${input.modelId} en ${input.deskWidthCm} cm`);
    }
  });

  it("places everything the same way with the stand and with an arm: only the explanation changes", () => {
    for (const input of everyInput) {
      const stand = computeDeskScene({ ...input, mount: "stand" });
      const arm = computeDeskScene({ ...input, mount: "arm" });
      assert.deepEqual({ ...arm, detail: "", notice: null }, { ...stand, detail: "", notice: null });
    }
  });
});

describe("desk layout", () => {
  it("centres the monitor alone, and the group when there is a laptop on the right", () => {
    assert.equal(scene().monitor.centerXMm, 0);
    assert.equal(scene().laptop, null);

    for (const input of everyInput.filter((item) => item.withLaptop)) {
      const { monitor, laptop, usedWidthCm } = computeDeskScene(input);
      assert.ok(laptop);
      const left = monitor.centerXMm - monitor.widthMm / 2;
      const right = laptop.centerXMm + laptop.widthMm / 2;
      const gap = laptop.centerXMm - laptop.widthMm / 2 - (monitor.centerXMm + monitor.widthMm / 2);
      near(left, -right, "conjunto centrado");
      near(gap, 60, "separación");
      assert.equal(Math.round(right - left) / 10, usedWidthCm);
      assert.deepEqual([laptop.widthMm, laptop.heightMm], [LAPTOP.widthMm, 221]);
    }
  });

  it("swaps width and height in portrait", () => {
    for (const modelId of ["feld-27", "feld-32-ref"] as const) {
      const { widthMm, heightMm } = getProductDimensions(modelId);
      const upright = scene({ modelId, vertical: true });
      assert.deepEqual([upright.monitor.widthMm, upright.monitor.heightMm], [heightMm, widthMm]);
      assert.equal(upright.notice, null);
      assert.ok(upright.usedWidthCm < scene({ modelId }).usedWidthCm);
    }
  });

  it("ignores portrait on Feld 38 Wide and says why", () => {
    const asked = scene({ modelId: "feld-38-wide", vertical: true });
    const normal = scene({ modelId: "feld-38-wide" });
    assert.equal(asked.notice, getIncompatibilityReason("feld-38-wide", "stand", "pro-pivot"));
    assert.match(plain(asked.notice ?? ""), /no gira a vertical.*90,5 cm/);
    assert.equal(normal.notice, null);
    assert.deepEqual({ ...asked, notice: null }, normal);

    const onArm = scene({ modelId: "feld-38-wide", vertical: true, mount: "arm" });
    assert.match(plain(onArm.notice ?? ""), /^El Feld 38 Wide .*de pie mediría 90,5 cm de alto/, "un brazo no tiene columna");
  });
});

describe("desk drawing", () => {
  it("projects the back edge above the surface line and the front edge below it", () => {
    for (const input of everyInput) {
      const [backLeft, backRight, frontRight, frontLeft] = computeDeskScene(input).deskTop;
      assert.ok(backLeft && backRight && frontRight && frontLeft);
      assert.ok(backLeft.zMm > 0 && backLeft.zMm === backRight.zMm);
      assert.ok(frontLeft.zMm < 0 && frontLeft.zMm === frontRight.zMm);
      assert.deepEqual([backLeft.xMm, frontLeft.xMm], [-backRight.xMm, -frontRight.xMm]);

      const half = input.deskWidthCm * 5;
      assert.ok(backRight.xMm < half && half < frontRight.xMm);
      // A la altura del vidrio la mesa mide lo que mide: ahí la escala es 1.
      const t = backRight.zMm / (backRight.zMm - frontRight.zMm);
      near(backRight.xMm + (frontRight.xMm - backRight.xMm) * t, half, "ancho en el plano del vidrio");
    }
  });

  it("recedes towards the same horizon as the front renders", () => {
    const read = (file: string) =>
      readFileSync(new URL(`../../../3d/${file}`, import.meta.url), "utf8");
    const height = /def room_camera\(.*cam_z=([\d.]+)/.exec(read("feld_scenes.py"))?.[1];
    const distance = /def shot_frente[\s\S]*?dist=([\d.]+)/.exec(read("render.py"))?.[1];
    const message = "cambió la cámara de 3d/: actualizar CAMERA en desk.ts;";

    const { deskTop, screenToEdgeCm } = scene({ modelId: "feld-27" });
    const [, back, front] = deskTop;
    assert.ok(back && front);
    // Los cantos laterales de la mesa se cortan en x = 0, a la altura de la cámara.
    const horizonMm = back.zMm - (back.xMm * (front.zMm - back.zMm)) / (front.xMm - back.xMm);
    near(horizonMm, Number(height) * 1000, message);
    const frontScale = front.xMm / (BASE.deskWidthCm * 5);
    near((screenToEdgeCm * 10 * frontScale) / (frontScale - 1), Number(distance) * 1000, message);
  });

  it("frames everything with air, even when it does not fit on the desk", () => {
    const axis = { normal: STAND.fixedAxisHeightMm, upright: STAND.minAxisHeightMm + STAND.travelMm };
    for (const input of everyInput) {
      const { frame, deskTop, deskThicknessMm, monitor, laptop } = computeDeskScene(input);
      const isUpright = monitor.heightMm > monitor.widthMm;
      const label = JSON.stringify(input);

      const reach = Math.max(
        ...deskTop.map((point) => Math.abs(point.xMm)),
        Math.abs(monitor.centerXMm) + monitor.widthMm / 2,
        laptop ? laptop.centerXMm + laptop.widthMm / 2 : 0
      );
      assert.ok(frame.widthMm / 2 - reach >= 30, label);

      const lowest = Math.min(...deskTop.map((point) => point.zMm)) - deskThicknessMm;
      assert.ok(lowest - frame.bottomMm >= 30, label);

      const monitorTop = (isUpright ? axis.upright : axis.normal) + monitor.heightMm / 2;
      const highest = Math.max(monitorTop, laptop?.heightMm ?? 0);
      assert.ok(frame.bottomMm + frame.heightMm - highest >= 30, label);
    }
  });

  it("lets the group stick out of the desk when it does not fit", () => {
    const { monitor, laptop } = scene({ modelId: "feld-38-wide", deskWidthCm: 120, withLaptop: true });
    assert.ok(laptop);
    assert.ok(monitor.centerXMm - monitor.widthMm / 2 < -600);
    assert.ok(laptop.centerXMm + laptop.widthMm / 2 > 600);
  });

  it("keeps the scale when switching models, so sizes can be compared", () => {
    for (const vertical of [false, true]) {
      for (const { id } of MODELS.filter((model) => model.supportsPivot || !vertical)) {
        const { frame } = scene({ modelId: id, vertical });
        const reference = scene({ vertical }).frame;
        assert.ok(Math.abs(frame.widthMm - reference.widthMm) < 2, id);
        assert.ok(Math.abs(frame.heightMm - reference.heightMm) < 2, id);
      }
    }
  });
});

describe("viewing distance", () => {
  it("measures from the glass to the front edge with the base against the wall", () => {
    for (const { id } of MODELS) {
      const { depthMm } = getProductDimensions(id);
      const expected = DESK_DEPTH_CM * 10 - (40 + 62 + depthMm);
      assert.equal(scene({ modelId: id }).screenToEdgeCm, expected / 10, id);
    }
    assert.deepEqual(
      MODELS.map(({ id }) => scene({ modelId: id }).screenToEdgeCm),
      [62, 61.7, 61.5]
    );
  });

  it("recommends a range per model", () => {
    assert.deepEqual(
      MODELS.map(({ id }) => scene({ modelId: id }).viewingDistanceCm),
      [{ min: 55, max: 80 }, { min: 65, max: 95 }, { min: 70, max: 100 }]
    );
  });

  it("tells where to sit: the distance to the edge plus what is missing reaches the range", () => {
    assert.equal(
      plain(scene({ modelId: "feld-27" }).detail),
      "En una mesa de 75 cm de profundidad, con la base contra la pared, la pantalla queda a 62 cm del borde. Conviene mirarla a una distancia de 55 a 80 cm: desde el borde de la mesa ya se ve bien."
    );
    for (const modelId of ["feld-32-ref", "feld-38-wide"] as const) {
      const { detail, screenToEdgeCm, viewingDistanceCm } = scene({ modelId });
      const missing = Number(/al menos (\d+) cm/.exec(plain(detail))?.[1]);
      assert.ok(screenToEdgeCm + missing >= viewingDistanceCm.min, modelId);
      assert.ok(screenToEdgeCm + missing - 1 < viewingDistanceCm.min, modelId);
      assert.ok(screenToEdgeCm + missing < viewingDistanceCm.max, modelId);
    }
  });

  it("presents the arm distance as an approximation", () => {
    const { detail, screenToEdgeCm } = scene({ mount: "arm" });
    assert.equal(screenToEdgeCm, 61.7);
    assert.match(plain(detail), /un brazo deja la pantalla a unos 62 cm del borde, según cuál uses/);
    assert.doesNotMatch(detail, /contra la pared/);
  });
});
