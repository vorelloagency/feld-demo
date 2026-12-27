import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ACCESSORIES,
  GLASS_OPTIONS,
  MODELS,
  STAND_OPTIONS,
  getAccessoryClash,
  getIncompatibilityReason,
  getModelById,
} from "../catalog.ts";
import { formatUsd } from "../format.ts";

const plain = (text: string) => text.replaceAll("\u00a0", " ");

describe("catalog", () => {
  it("says who each model is for and who it is not for, with the figures of its own sheet", () => {
    for (const model of MODELS) {
      assert.match(model.bestFor, /^[A-ZÁÉÍÓÚÑ].+\.$/, model.id);
      assert.match(model.notFor, /^No es para .+: .+\.$/, model.id);
    }

    const f27 = getModelById("feld-27");
    const f32 = getModelById("feld-32-ref");
    const f38 = getModelById("feld-38-wide");
    assert.ok(plain(f27.notFor).includes(`trabaja a ${f27.refreshHz} Hz`));
    assert.match(f27.backlightZones, /sin zonas/);
    assert.ok(f32.notFor.includes(formatUsd(f32.basePriceUsd - f27.basePriceUsd)));
    assert.match(plain(f32.notFor), /cuesta USD 2\.300 menos/);
    assert.ok(f38.notFor.includes(`${f38.ppi} píxeles por pulgada`));
  });

  it("keeps the approved prices", () => {
    assert.deepEqual(
      MODELS.map((model) => [model.id, model.basePriceUsd]),
      [["feld-27", 1590], ["feld-32-ref", 3890], ["feld-38-wide", 2590]]
    );
  });

  it("finds the clash between light bar and hood in both directions", () => {
    assert.equal(getAccessoryClash("color-hood", ["light-bar"]), "light-bar");
    assert.equal(getAccessoryClash("light-bar", ["color-hood"]), "color-hood");
    assert.equal(getAccessoryClash("color-hood", ["tb5-cable", "light-bar"]), "light-bar");
  });

  it("finds no clash when nothing shares the same edge", () => {
    assert.equal(getAccessoryClash("light-bar", []), null);
    assert.equal(getAccessoryClash("light-bar", ["tb5-cable"]), null);
    assert.equal(getAccessoryClash("light-bar", ["light-bar"]), null);
    assert.equal(getAccessoryClash("tb5-cable", ["light-bar", "color-hood"]), null);
  });

  it("has a single pair of accessories that exclude each other", () => {
    // El mensaje de `accessory-clash` nombra a estos dos: si aparece otro par, hay que reescribirlo.
    const pairs = ACCESSORIES.flatMap(({ id, excludes = [] }) => excludes.map((other) => [id, other]));
    assert.deepEqual(pairs, [["light-bar", "color-hood"], ["color-hood", "light-bar"]]);
  });

  it("only rejects portrait rotation and the hood, and only on Feld 38 Wide", () => {
    const rejected = MODELS.flatMap((model) => [
      ...STAND_OPTIONS.filter(({ id }) => getIncompatibilityReason(model.id, "stand", id)),
      ...ACCESSORIES.filter(({ id }) => getIncompatibilityReason(model.id, "accessory", id)),
    ].map((option) => [model.id, option.id]));
    assert.deepEqual(rejected, [["feld-38-wide", "pro-pivot"], ["feld-38-wide", "color-hood"]]);

    const stand = plain(getIncompatibilityReason("feld-38-wide", "stand", "pro-pivot") ?? "");
    const hood = plain(getIncompatibilityReason("feld-38-wide", "accessory", "color-hood") ?? "");
    assert.match(stand, /^El Feld 38 Wide no gira a vertical: mide 90,5 cm de ancho/);
    assert.match(hood, /27″ y 32″.*90,5 cm del Feld 38 Wide\.$/);
    assert.ok(!hood.includes("curvatura"), "el Feld 38 Wide es plano");
  });

  const texts = [...MODELS, ...GLASS_OPTIONS, ...STAND_OPTIONS, ...ACCESSORIES].flatMap((item) =>
    Object.values(item).flat().filter((value) => typeof value === "string")
  );

  it("keeps units next to their number, so a line break cannot split them", () => {
    for (const text of texts) {
      assert.doesNotMatch(text, /\d (?:[%×]|(?:cm|mm|m|Hz|W|K|Gbps|nits)(?![a-zá-ú]))|[<>] \d/, text);
    }
  });

  it("writes thousands with a point, except in a resolution", () => {
    for (const text of texts) assert.doesNotMatch(text, /(?<![\d.]|× )\d{4,}(?!\d|\u00a0×)/, text);
  });

  it("recommends the glass by the window the screen reflects, the one behind the person", () => {
    for (const { id, description } of GLASS_OPTIONS) assert.match(description, /ventana a tu espalda/, id);
  });

  it("lists what comes in every box", () => {
    for (const model of MODELS) {
      assert.equal(model.inTheBox[0], `Monitor ${model.name}`);
      assert.ok(model.inTheBox.length >= 4, model.id);
    }
  });
});
