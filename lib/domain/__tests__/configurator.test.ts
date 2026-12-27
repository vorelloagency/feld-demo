import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getGlassById, getModelById, getStandById, type AccessoryId } from "../catalog.ts";
import {
  DEFAULT_CONFIGURATION,
  configToSearchParams,
  parseConfigFromSearchParams,
  resolveConfiguration,
  toggleAccessory,
  type MonitorConfiguration,
} from "../configurator.ts";

const plain = (text: string) => text.replaceAll("\u00a0", " ");

const configWith = (
  accessoryIds: readonly AccessoryId[],
  modelId: MonitorConfiguration["modelId"] = "feld-32-ref"
): MonitorConfiguration => ({ ...DEFAULT_CONFIGURATION, modelId, accessoryIds });

describe("configurator", () => {
  it("calculates price breakdown cleanly for Feld 32 Reference with upgrades", () => {
    const resolved = resolveConfiguration({
      modelId: "feld-32-ref",
      glassId: "nano",
      standId: "pro-pivot",
      accessoryIds: ["tb5-cable", "color-hood"],
    });

    assert.equal(resolved.conflicts.length, 0);
    // 3890 + 250 + 220 + 95 + 140 = 4595
    assert.equal(resolved.unitPriceUsd, 4595);
    assert.equal(resolved.breakdown.length, 5);
  });

  it("starts at the base price and lists what is included at zero", () => {
    const { config, unitPriceUsd, breakdown } = resolveConfiguration(DEFAULT_CONFIGURATION);
    assert.equal(unitPriceUsd, getModelById(config.modelId).basePriceUsd);
    assert.deepEqual(
      breakdown.map(({ id, amountUsd }) => [id, amountUsd]),
      [
        [config.modelId, unitPriceUsd],
        [config.glassId, 0],
        [config.standId, 0],
      ]
    );
  });

  it("falls back to the height-adjustable stand and drops the hood on Feld 38 Wide", () => {
    const resolved = resolveConfiguration({
      modelId: "feld-38-wide",
      glassId: "standard",
      standId: "pro-pivot",
      accessoryIds: ["color-hood", "tb5-cable"],
    });

    assert.equal(resolved.config.standId, "pro-height");
    assert.deepEqual(resolved.config.accessoryIds, ["tb5-cable"]);
    assert.deepEqual(
      resolved.conflicts.map(({ code, message }) => [code, plain(message)]),
      [
        [
          "stand-pivot-unsupported",
          "Quedó la peana regulable en altura: el Feld 38 Wide mide 90,5 cm de ancho y no puede girar a vertical.",
        ],
        [
          "accessory-hood-unsupported",
          "Quedó sin visera: se fabrica para 27″ y 32″, y no cubre los 90,5 cm del Feld 38 Wide.",
        ],
      ]
    );
    // 2590 + 0 + 180 + 95 = 2865
    assert.equal(resolved.unitPriceUsd, 2865);
  });

  it("keeps the light bar when bar and hood arrive together, in any order", () => {
    for (const accessoryIds of [
      ["light-bar", "color-hood"],
      ["color-hood", "light-bar"],
    ] as const) {
      const resolved = resolveConfiguration({ modelId: "feld-32-ref", standId: "fixed", accessoryIds });
      assert.deepEqual(resolved.config.accessoryIds, ["light-bar"]);
      assert.deepEqual(resolved.conflicts, [
        {
          code: "accessory-clash",
          message: "Quedó la barra de luz, sin la visera: las dos van en el canto superior.",
        },
      ]);
      // 3890 + 160: la visera no se cobra.
      assert.equal(resolved.unitPriceUsd, 4050);
      assert.equal(resolved.breakdown.some((item) => item.label === "Visera"), false);
    }
  });

  it("opens an old link that carries both accessories", () => {
    const parsed = parseConfigFromSearchParams(
      new URLSearchParams("model=feld-27&stand=fixed&acc=tb5-cable,color-hood,light-bar")
    );
    assert.deepEqual(parsed.config.accessoryIds, ["tb5-cable", "light-bar"]);
    assert.deepEqual(parsed.conflicts.map((c) => c.code), ["accessory-clash"]);
    assert.equal(parsed.unitPriceUsd, 1590 + 95 + 160);
    assert.equal(configToSearchParams(parsed.config).get("acc"), "tb5-cable,light-bar");
  });

  it("reports only the hood when Feld 38 Wide receives both accessories", () => {
    const resolved = resolveConfiguration({
      modelId: "feld-38-wide",
      accessoryIds: ["color-hood", "light-bar"],
    });
    assert.deepEqual(resolved.config.accessoryIds, ["light-bar"]);
    assert.deepEqual(resolved.conflicts.map((c) => c.code), ["accessory-hood-unsupported"]);
  });

  it("adds and removes an accessory without touching the rest of the configuration", () => {
    const start = configWith(["light-bar"]);
    const added = toggleAccessory(start, "tb5-cable");
    assert.deepEqual(added, {
      config: { ...start, accessoryIds: ["tb5-cable", "light-bar"] },
      conflicts: [],
    });
    const removed = toggleAccessory(added.config, "light-bar");
    assert.deepEqual(removed, {
      config: { ...start, accessoryIds: ["tb5-cable"] },
      conflicts: [],
    });
    assert.deepEqual(start.accessoryIds, ["light-bar"], "no modifica la configuración que recibe");
  });

  it("lets the last accessory touched win, in both directions", () => {
    const hoodLast = toggleAccessory(configWith(["tb5-cable", "light-bar"]), "color-hood");
    assert.deepEqual(hoodLast.config.accessoryIds, ["tb5-cable", "color-hood"]);
    assert.deepEqual(hoodLast.conflicts, [
      {
        code: "accessory-clash",
        message: "Quedó la visera, sin la barra de luz: las dos van en el canto superior.",
      },
    ]);

    const barLast = toggleAccessory(hoodLast.config, "light-bar");
    assert.deepEqual(barLast.config.accessoryIds, ["tb5-cable", "light-bar"]);
    assert.match(barLast.conflicts[0]?.message ?? "", /^Quedó la barra de luz, sin la visera: /);

    for (const { config } of [hoodLast, barLast]) {
      assert.equal(resolveConfiguration(config).conflicts.length, 0);
    }
  });

  it("does not add an accessory the model cannot carry", () => {
    const wide = configWith(["light-bar"], "feld-38-wide");
    const result = toggleAccessory(wide, "color-hood");
    assert.equal(result.config, wide);
    assert.deepEqual(result.conflicts, [], "la barra no sale por algo que no se agregó");
  });

  it("keeps deterministic accessory order and round-trips through URLSearchParams", () => {
    const resolved = resolveConfiguration({
      modelId: "feld-27",
      glassId: "nano",
      standId: "pro-pivot",
      accessoryIds: ["color-hood", "tb5-cable"],
    });

    const params = configToSearchParams(resolved.config);
    assert.equal(params.get("model"), "feld-27");
    assert.equal(params.get("glass"), "nano");
    assert.equal(params.get("stand"), "pro-pivot");
    assert.equal(params.get("acc"), "tb5-cable,color-hood");

    const parsed = parseConfigFromSearchParams(params);
    assert.equal(parsed.conflicts.length, 0);
    assert.deepEqual(parsed.config, resolved.config);
    assert.equal(parsed.unitPriceUsd, resolved.unitPriceUsd);
  });

  it("reads the same configuration from URLSearchParams and from Next's searchParams object", () => {
    const query = "model=feld-27&glass=nano&stand=vesa&acc=light-bar";
    const fromObject = parseConfigFromSearchParams({
      model: "feld-27",
      glass: ["nano", "standard"],
      stand: "vesa",
      acc: "light-bar",
      utm_source: undefined,
    });
    assert.deepEqual(fromObject, parseConfigFromSearchParams(new URLSearchParams(query)));
  });

  it("explains what it kept when a link carries values it does not know", () => {
    const parsed = parseConfigFromSearchParams(
      new URLSearchParams("model=unknown&glass=laser&stand=magic&acc=fake,light-bar,otro")
    );

    assert.deepEqual(parsed.config, { ...DEFAULT_CONFIGURATION, accessoryIds: ["light-bar"] });
    assert.ok(parsed.conflicts.every((c) => c.code === "invalid-url-param"));

    const [model, glass, stand, accessory, ...rest] = parsed.conflicts.map((c) => c.message);
    assert.deepEqual(rest, []);
    assert.ok(model?.includes(getModelById(DEFAULT_CONFIGURATION.modelId).name));
    assert.ok(glass?.includes(getGlassById(DEFAULT_CONFIGURATION.glassId).shortLabel.toLowerCase()));
    assert.ok(stand?.includes(getStandById(DEFAULT_CONFIGURATION.standId).name.toLowerCase()));
    assert.match(accessory ?? "", /accesorio.*quedó afuera/);
    for (const { message } of parsed.conflicts) {
      assert.doesNotMatch(message, /unknown|laser|magic|fake|otro/, "no repite texto que viene del enlace");
    }
  });

  it("says nothing about a link without parameters", () => {
    const parsed = parseConfigFromSearchParams(new URLSearchParams("model=&acc=,"));
    assert.deepEqual(parsed.config, DEFAULT_CONFIGURATION);
    assert.deepEqual(parsed.conflicts, []);
  });

  it("deduplicates accessories and produces stable config keys", () => {
    const a = resolveConfiguration({
      modelId: "feld-32-ref",
      accessoryIds: ["light-bar", "tb5-cable", "light-bar"],
    });
    const b = resolveConfiguration({
      modelId: "feld-32-ref",
      accessoryIds: ["tb5-cable", "light-bar"],
    });

    assert.equal(a.configKey, b.configKey);
    assert.equal(a.unitPriceUsd, b.unitPriceUsd);
  });
});
