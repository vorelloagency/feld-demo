import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  CURRENT_MONITORS,
  getCurrentMonitorById,
  getCurrentMonitorDimensions,
  type CurrentMonitorId,
} from "../current-monitors.ts";
import { mmToCm } from "../product-geometry.ts";

describe("current-monitors", () => {
  it("knows the density and the size of every format", () => {
    const sheet = CURRENT_MONITORS.map(({ id }) => {
      const { ppi, widthMm, heightMm } = getCurrentMonitorDimensions(id);
      return [id, ppi, mmToCm(widthMm), mmToCm(heightMm)];
    });
    assert.deepEqual(sheet, [
      ["24-1080p", 93, 54.5, 32.7],
      ["27-1440p", 109, 61.6, 36.7],
      ["27-4k", 163, 61.6, 36.7],
      ["34-uwqhd", 110, 81.5, 36.4],
    ]);
  });

  it("derives the panel from its diagonal and pixels, with square pixels", () => {
    for (const { id, diagonalInches, horizontalPx, verticalPx } of CURRENT_MONITORS) {
      const { activeWidthMm, activeHeightMm } = getCurrentMonitorDimensions(id);
      const diagonal = Math.hypot(activeWidthMm, activeHeightMm) / 25.4;
      assert.ok(Math.abs(diagonal - diagonalInches) < 1e-9, id);
      const pitchGap = activeWidthMm / horizontalPx - activeHeightMm / verticalPx;
      assert.ok(Math.abs(pitchGap) < 1e-9, id);
    }
  });

  it("adds the same plastic frame to every format, with a taller chin", () => {
    for (const { id } of CURRENT_MONITORS) {
      const size = getCurrentMonitorDimensions(id);
      assert.ok(Math.abs(size.widthMm - size.activeWidthMm - 18) < 1e-9, id);
      assert.ok(Math.abs(size.heightMm - size.activeHeightMm - 9 - size.chinMm) < 1e-9, id);
      assert.ok(size.chinMm > 9, id);
    }
  });

  it("finds each format by id and rejects the ones it does not know", () => {
    for (const monitor of CURRENT_MONITORS) {
      assert.equal(getCurrentMonitorById(monitor.id), monitor);
    }
    assert.throws(() => getCurrentMonitorById("32-8k" as CurrentMonitorId), /32-8k/);
  });
});
