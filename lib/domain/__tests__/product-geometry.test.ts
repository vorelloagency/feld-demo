import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MODELS } from "../catalog.ts";
import {
  BEZEL_MM,
  MOUNT_FIELD,
  PANEL_GEOMETRY,
  PORTS,
  PORT_BAY,
  STAND,
  buildGeometryExport,
  canPivot,
  getForwardTipAngleDeg,
  getProductDimensions,
} from "../product-geometry.ts";

describe("product-geometry", () => {
  it("keeps the spec sheet equal to the geometry", () => {
    const sheet = MODELS.map((m) => [m.id, m.widthCm, m.heightCm, m.depthCm, m.ppi, m.activeDiagonalInches]);
    assert.deepEqual(sheet, [
      ["feld-27", 61.3, 35.2, 2.8, 218, 27],
      ["feld-32-ref", 71.3, 40.8, 3.1, 224, 31.5],
      ["feld-38-wide", 90.5, 39.1, 3.3, 146, 38],
    ]);
    for (const model of MODELS) {
      const { horizontalPx, verticalPx } = PANEL_GEOMETRY[model.id];
      assert.ok(model.resolution.startsWith(`${horizontalPx}\u00a0× ${verticalPx} `), model.id);
      assert.equal(
        model.ports.some((port) => port.startsWith("Audio")),
        PORTS.some((port) => port.kind === "audio" && port.models.includes(model.id))
      );
    }
  });

  it("feeds Blender the same measurements the site shows", () => {
    const file = new URL("../../../3d/geometry.json", import.meta.url);
    const exported = JSON.parse(readFileSync(file, "utf8"));
    assert.deepEqual(
      exported,
      JSON.parse(JSON.stringify(buildGeometryExport())),
      "3d/geometry.json quedó viejo: correr 3d/export-geometry.ts y volver a renderizar"
    );
  });

  it("uses the same bezel on the four sides of the three models", () => {
    for (const { id } of MODELS) {
      const d = getProductDimensions(id);
      assert.ok(Math.abs(d.widthMm - d.activeWidthMm - BEZEL_MM * 2) < 1e-9);
      assert.ok(Math.abs(d.heightMm - d.activeHeightMm - BEZEL_MM * 2) < 1e-9);
    }
  });

  it("only offers portrait rotation when the monitor clears the base", () => {
    assert.equal(canPivot("feld-27"), true);
    assert.equal(canPivot("feld-32-ref"), true);
    assert.equal(canPivot("feld-38-wide"), false);
    for (const model of MODELS) {
      assert.equal(model.supportsPivot, canPivot(model.id));
      assert.equal(model.compatibleStands.includes("pro-pivot"), canPivot(model.id));
    }
  });

  it("stays standing when tilted ten degrees at full height", () => {
    const highest = STAND.minAxisHeightMm + STAND.travelMm;
    for (const { id } of MODELS) {
      assert.ok(getForwardTipAngleDeg(id, highest) > 10, id);
      assert.ok(getForwardTipAngleDeg(id, STAND.fixedAxisHeightMm) > getForwardTipAngleDeg(id, highest));
    }
  });

  it("fits every port inside the bay, and the bay beside the mount", () => {
    assert.deepEqual(PORTS.map((port) => port.number), [1, 2, 3, 4, 5, 6, 7]);
    for (let i = 1; i < PORTS.length; i += 1) {
      assert.ok(PORTS[i]!.offsetMm - PORTS[i - 1]!.offsetMm >= 14, `puerto ${i + 1}`);
    }
    assert.ok(PORTS.at(-1)!.offsetMm < PORT_BAY.widthMm);
    const bayInnerEdge = PORT_BAY.centerXMm - PORT_BAY.widthMm / 2;
    const bayOuterEdge = PORT_BAY.centerXMm + PORT_BAY.widthMm / 2;
    assert.ok(bayInnerEdge > MOUNT_FIELD.sizeMm / 2);
    for (const { id } of MODELS) assert.ok(bayOuterEdge < getProductDimensions(id).widthMm / 2, id);
  });
});
