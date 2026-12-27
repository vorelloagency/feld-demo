import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, it } from "node:test";
import { ACCESSORIES, GLASS_OPTIONS, MODELS } from "../../domain/catalog.ts";
import { resolveConfiguration, type MonitorConfiguration } from "../../domain/configurator.ts";
import { MODEL_SHOT, getBackShots, getFrontShot, getGlassShot, getVerticalShot } from "../product-shots.ts";
import { APPROACH, CABLE, RENDERS, TURN, type RenderFile, type RenderId } from "../renders.generated.ts";
import { getApproachFrameUrl, getCableFrameUrl, getRender, getTurnFrameUrl } from "../renders.ts";

/** Todo lo que se puede comprar: cada combinación que el catálogo deja como está. */
const configurations: MonitorConfiguration[] = MODELS.flatMap((model) =>
  GLASS_OPTIONS.flatMap(({ id: glassId }) =>
    model.compatibleStands.flatMap((standId) =>
      Array.from({ length: 2 ** ACCESSORIES.length }, (_, mask) => ({
        modelId: model.id,
        glassId,
        standId,
        accessoryIds: ACCESSORIES.filter((_, bit) => mask & (1 << bit)).map(({ id }) => id),
      })).filter((config) => resolveConfiguration(config).conflicts.length === 0)
    )
  )
);

const shotsOf = (config: MonitorConfiguration): RenderId[] => {
  const { base, layers } = getBackShots(config);
  const vertical = getVerticalShot(config);
  return [getFrontShot(config), ...(vertical ? [vertical] : []), base, ...layers, getGlassShot(config)];
};
const describeConfig = ({ modelId, glassId, standId, accessoryIds }: MonitorConfiguration) =>
  [modelId, glassId, standId, ...accessoryIds].join(" ");

describe("product shots", () => {
  it("covers every configuration on sale with an exported render", () => {
    assert.equal(configurations.length, 120);
    for (const config of configurations) {
      for (const id of shotsOf(config)) assert.ok(id in RENDERS, `${describeConfig(config)}: falta ${id}`);
    }
  });

  it("never shows a stand with the VESA mount, and always shows it otherwise", () => {
    for (const config of configurations) {
      const { base, layers } = getBackShots(config);
      const vertical = getVerticalShot(config);
      if (config.standId === "vesa") {
        assert.match(getFrontShot(config), /-vesa(-|$)/, describeConfig(config));
        assert.match(base, /-vesa$/, describeConfig(config));
        if (vertical) assert.match(vertical, /-vesa$/, describeConfig(config));
        assert.ok(!layers.some((id) => id.endsWith("-capa-cable")), "el cable se apoyaría en una mesa que no está");
      } else {
        for (const id of [getFrontShot(config), base, vertical ?? "", ...layers]) assert.doesNotMatch(id, /vesa/, id);
      }
    }
  });

  it("shows each chosen accessory once, and none that was not chosen", () => {
    for (const config of configurations) {
      const seen = getBackShots(config).layers.join(" ");
      for (const [id, layer] of [["tb5-cable", "capa-cable"], ["light-bar", "capa-barra"], ["color-hood", "capa-visera"]] as const) {
        assert.equal(seen.includes(layer), config.accessoryIds.includes(id), describeConfig(config));
      }
      assert.equal(getFrontShot(config).endsWith("-barra"), config.accessoryIds.includes("light-bar"));
      assert.equal(getFrontShot(config).endsWith("-visera"), config.accessoryIds.includes("color-hood"));
    }
  });

  it("keeps each model at its real width, with the same margin on both sides", () => {
    for (const { id, widthCm } of MODELS) {
      const { frame }: RenderFile = RENDERS[MODEL_SHOT[id]];
      // La ficha redondea el ancho al milímetro.
      assert.ok(Math.abs(frame!.widthMm - 80 - widthCm * 10) <= 0.5, `${id}: ${frame!.widthMm} mm`);
    }
  });

  it("points only to files that exist in public", () => {
    const urls = (Object.keys(RENDERS) as RenderId[]).flatMap((id) => {
      const { src, webp, avif } = getRender(id);
      return [src, ...[webp, avif ?? ""].join(", ").split(", ").filter(Boolean).map((entry) => entry.split(" ")[0])];
    });
    for (const small of [true, false]) {
      for (let i = 0; i < TURN.count; i++) urls.push(getTurnFrameUrl(i, small));
      for (let step = 1; step <= APPROACH.count; step++) urls.push(getApproachFrameUrl(step, small));
      for (let i = 0; i < CABLE.count; i++) urls.push(getCableFrameUrl(i, small));
    }
    const missing = urls.filter((url) => !existsSync(new URL(`../../../public${url}`, import.meta.url)));
    assert.deepEqual(missing, []);
  });
});
