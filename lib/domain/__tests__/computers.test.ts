import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MODELS, type ModelId } from "../catalog.ts";
import {
  COMPUTERS,
  checkComputer,
  getVideoBandwidthGbps,
  isCovered,
  type ComputerId,
} from "../computers.ts";
import { PANEL_GEOMETRY } from "../product-geometry.ts";

/** Hercios confirmados a resolución nativa. "?" es consultar y "no", incompatible. */
const EXPECTED: Record<ComputerId, Record<ModelId, number | "?" | "no">> = {
  "mac-m5-m6": { "feld-27": 60, "feld-32-ref": 60, "feld-38-wide": 120 },
  "mac-m3-m4": { "feld-27": 60, "feld-32-ref": 60, "feld-38-wide": 60 },
  "mac-m1-m2": { "feld-27": 60, "feld-32-ref": "?", "feld-38-wide": 60 },
  "pc-rtx-50": { "feld-27": 60, "feld-32-ref": 120, "feld-38-wide": 120 },
  "pc-rtx-30-40": { "feld-27": 60, "feld-32-ref": 60, "feld-38-wide": 120 },
  "pc-radeon-9000": { "feld-27": 60, "feld-32-ref": 120, "feld-38-wide": 120 },
  "pc-thunderbolt-5": { "feld-27": 60, "feld-32-ref": "?", "feld-38-wide": 60 },
  "pc-thunderbolt-4": { "feld-27": "?", "feld-32-ref": "?", "feld-38-wide": "?" },
  "hdmi-only": { "feld-27": "no", "feld-32-ref": "no", "feld-38-wide": "no" },
  other: { "feld-27": "?", "feld-32-ref": "?", "feld-38-wide": "?" },
};

const everyCheck = MODELS.flatMap((model) =>
  COMPUTERS.map((computer) => ({ model, computer, check: checkComputer(model.id, computer.id) }))
);

describe("computers", () => {
  it("answers every computer and model with the expected verdict", () => {
    for (const { model, computer, check } of everyCheck) {
      const expected = EXPECTED[computer.id][model.id];
      const actual =
        check.verdict === "confirmado" ? check.hz : check.verdict === "consultar" ? "?" : "no";
      assert.equal(actual, expected, `${computer.id} con ${model.id}`);
    }
  });

  it("never confirms a mode beyond what the manufacturer publishes or the panel shows", () => {
    for (const { model, computer, check } of everyCheck) {
      if (check.hz === null) continue;
      const { horizontalPx, verticalPx } = PANEL_GEOMETRY[model.id];
      assert.ok(isCovered({ horizontalPx, verticalPx, hz: check.hz }, computer.publishedModes));
      assert.ok(check.hz <= model.refreshHz);
      assert.ok(check.headline.includes(`${check.hz}\u00a0Hz`));
    }
  });

  it("does not promise 120 Hz at 6K on any Mac", () => {
    for (const computer of COMPUTERS.filter((option) => option.group === "Mac")) {
      assert.notEqual(checkComputer("feld-32-ref", computer.id).hz, 120);
    }
    assert.match(checkComputer("feld-32-ref", "mac-m5-m6").explanation, /120\u00a0Hz.*Apple.*Contá con 60/);
  });

  it("requires both the size and the pixel rate to be covered", () => {
    const published = [
      { horizontalPx: 7680, verticalPx: 4320, hz: 60 },
      { horizontalPx: 3840, verticalPx: 2160, hz: 240 },
    ];
    assert.equal(isCovered({ horizontalPx: 5120, verticalPx: 2160, hz: 120 }, published), true);
    assert.equal(isCovered({ horizontalPx: 6144, verticalPx: 3456, hz: 120 }, published), false);
    assert.equal(isCovered({ horizontalPx: 7681, verticalPx: 100, hz: 1 }, published), false);
    assert.equal(isCovered({ horizontalPx: 100, verticalPx: 100, hz: 1 }, []), false);
  });

  it("calculates uncompressed bandwidth and says when the signal travels compressed", () => {
    const gbps = (horizontalPx: number, verticalPx: number, hz: number) =>
      Number(getVideoBandwidthGbps({ horizontalPx, verticalPx, hz }).toFixed(1));

    assert.equal(gbps(5120, 2880, 60), 27.7);
    assert.equal(gbps(6144, 3456, 60), 39.8);
    assert.equal(gbps(6144, 3456, 120), 82);
    assert.equal(gbps(5120, 2160, 120), 42.8);

    // 82 Gbps no entran en los 77,37 útiles de DisplayPort 2.1.
    assert.equal(checkComputer("feld-32-ref", "pc-rtx-50").signal, "comprimida con DSC");
    assert.equal(checkComputer("feld-38-wide", "pc-rtx-50").signal, "sin comprimir");
    assert.equal(checkComputer("feld-27", "pc-rtx-30-40").signal, "comprimida con DSC");
    assert.equal(checkComputer("feld-32-ref", "mac-m5-m6").signal, null);
  });

  it("gives cable and watts only for the connection that carries them", () => {
    const mac27 = checkComputer("feld-27", "mac-m5-m6");
    assert.equal(mac27.chargeW, 96);
    assert.match(mac27.cable ?? "", /Thunderbolt 5, puerto\u00a01/);
    assert.match(mac27.chargeNote ?? "", /140\u00a0W/);

    const mac32 = checkComputer("feld-32-ref", "mac-m5-m6");
    assert.equal(mac32.chargeW, 140);
    assert.equal(mac32.chargeNote, null);

    const desktop = checkComputer("feld-32-ref", "pc-rtx-50");
    assert.equal(desktop.chargeW, null);
    assert.match(desktop.cable ?? "", /DisplayPort, puerto\u00a03/);
    assert.match(desktop.chargeNote ?? "", /solo la imagen/);

    assert.equal(checkComputer("feld-27", "hdmi-only").headline, "El Feld 27 no tiene entrada HDMI");
    for (const id of ["hdmi-only", "other"] as const) {
      const check = checkComputer("feld-38-wide", id);
      assert.equal(check.cable, null);
      assert.equal(check.chargeW, null);
      assert.equal(check.chargeNote, null);
    }
  });

  it("does not say that a maker published anything about a computer it did not make", () => {
    const { explanation } = checkComputer("feld-27", "pc-thunderbolt-4");
    assert.match(explanation, /^Lo que publica Intel no alcanza a cubrir /);
    assert.match(checkComputer("feld-32-ref", "mac-m1-m2").explanation, /^Apple dice «6K» sin aclarar /);
    assert.match(checkComputer("feld-32-ref", "pc-thunderbolt-5").explanation, /^Intel dice «6K» sin aclarar /);
    for (const { check } of everyCheck) assert.doesNotMatch(check.explanation, /publica .*para tu equipo/);
  });

  it("names computers as people do in the Río de la Plata", () => {
    const texts = [...COMPUTERS.map(({ detail }) => detail), ...everyCheck.map(({ check }) => check.chargeNote ?? "")];
    for (const text of texts) assert.doesNotMatch(text, /\bgráfica|\b(?:un|el) Mac/i, text);
  });

  it("backs every published figure with a source", () => {
    assert.equal(new Set(COMPUTERS.map((option) => option.id)).size, COMPUTERS.length);
    for (const computer of COMPUTERS) {
      assert.equal(computer.sources.length > 0, computer.publishedModes.length > 0, computer.id);
      for (const source of computer.sources) assert.match(source.url, /^https:\/\//);
    }
  });
});
