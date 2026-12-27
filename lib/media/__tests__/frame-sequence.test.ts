import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { drawFrame, type FrameSequence } from "../frame-sequence.ts";

/** Una secuencia de cinco cuadros en la que solo llegaron los de `loaded`. El canvas viene de borrar algo. */
function draw(loaded: readonly number[], position: number) {
  const drawn: { index: number; alpha: number; mode: string }[] = [];
  const context = {
    canvas: { width: 100, height: 60 },
    globalAlpha: 0.3,
    globalCompositeOperation: "destination-out",
    clearRect: () => drawn.splice(0),
    drawImage(image: number) {
      drawn.push({ index: image, alpha: Number(this.globalAlpha.toFixed(3)), mode: this.globalCompositeOperation });
    },
  };
  const nearest = (index: number) => {
    const [best] = [...loaded].sort((a, b) => Math.abs(a - index) - Math.abs(b - index));
    return best === undefined ? undefined : { index: best, image: best };
  };
  drawFrame(
    context as unknown as CanvasRenderingContext2D,
    { nearest } as unknown as FrameSequence,
    position
  );
  if (loaded.length) assert.deepEqual([context.globalAlpha, context.globalCompositeOperation], [1, "source-over"]);
  return drawn;
}

describe("drawFrame", () => {
  it("blends two neighbors in proportion to the position", () => {
    assert.deepEqual(draw([0, 1, 2, 3, 4], 2.25), [
      { index: 2, alpha: 0.75, mode: "lighter" },
      { index: 3, alpha: 0.25, mode: "lighter" },
    ]);
  });

  it("draws a single frame while its neighbors are missing", () => {
    assert.deepEqual(draw([0, 4], 1.8), [{ index: 0, alpha: 1, mode: "source-over" }]);
    assert.deepEqual(draw([0, 2, 4], 1.8), [{ index: 2, alpha: 1, mode: "source-over" }]);
    assert.deepEqual(draw([0, 2, 4], 2.8), [{ index: 2, alpha: 1, mode: "source-over" }]);
    assert.deepEqual(draw([0, 2, 4], 3.6), [{ index: 4, alpha: 1, mode: "source-over" }]);
  });

  it("shows the last frame whole, and nothing before the first one arrives", () => {
    assert.deepEqual(draw([0, 1, 2, 3, 4], 4), [{ index: 4, alpha: 1, mode: "source-over" }]);
    assert.deepEqual(draw([], 2), []);
  });
});
