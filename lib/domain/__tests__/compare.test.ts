import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MODELS, getModelById, type ModelId } from "../catalog.ts";
import { checkUpgrade, getSpecTable, getUpgradeVerdict, type UpgradeVerdict } from "../compare.ts";
import { CURRENT_MONITORS, getCurrentMonitorById, type CurrentMonitorId } from "../current-monitors.ts";
import { PANEL_GEOMETRY } from "../product-geometry.ts";

const plain = (text: string) => text.replaceAll("\u00a0", " ");

/** Veredicto, cambio de ppp en % y centímetros de ancho, para las doce combinaciones. */
const EXPECTED: Record<ModelId, Record<CurrentMonitorId, [UpgradeVerdict, number, number]>> = {
  "feld-27": {
    "24-1080p": ["conviene", 134, 6.8],
    "27-1440p": ["conviene", 100, -0.3],
    "27-4k": ["depende", 34, -0.3],
    "34-uwqhd": ["depende", 98, -20.2],
  },
  "feld-32-ref": {
    "24-1080p": ["conviene", 141, 16.8],
    "27-1440p": ["conviene", 106, 9.7],
    "27-4k": ["depende", 37, 9.7],
    "34-uwqhd": ["depende", 104, -10.2],
  },
  "feld-38-wide": {
    "24-1080p": ["conviene", 57, 36],
    "27-1440p": ["depende", 34, 28.9],
    "27-4k": ["no-conviene", -10, 28.9],
    "34-uwqhd": ["depende", 33, 9],
  },
};

const everyUpgrade = MODELS.flatMap((model) =>
  CURRENT_MONITORS.map((current) => ({ model, current, check: checkUpgrade(model.id, current.id) }))
);

describe("upgrade verdict", () => {
  it("applies the rules in order, on both sides of every limit", () => {
    assert.equal(getUpgradeVerdict(-0.001, 40), "no-conviene");
    assert.equal(getUpgradeVerdict(-0.001, -40), "no-conviene");
    assert.equal(getUpgradeVerdict(0, 40), "depende");
    assert.equal(getUpgradeVerdict(0.499, 40), "depende");
    assert.equal(getUpgradeVerdict(0.5, 0), "conviene");
    assert.equal(getUpgradeVerdict(0.5, -5), "conviene");
    assert.equal(getUpgradeVerdict(0.5, -5.1), "depende");
    assert.equal(getUpgradeVerdict(3, -5.1), "depende");
  });

  it("answers the twelve combinations", () => {
    assert.equal(everyUpgrade.length, 12);
    for (const { model, current, check } of everyUpgrade) {
      assert.deepEqual(
        [check.verdict, check.ppi.changePct, check.widthCm.diff],
        EXPECTED[model.id][current.id],
        `${current.label} a ${model.name}`
      );
    }
  });

  it("gives figures that add up with the ones on screen", () => {
    for (const { model, check } of everyUpgrade) {
      assert.equal(check.ppi.feld, model.ppi);
      const { current, feld, diff } = check.widthCm;
      assert.equal(feld, model.widthCm);
      assert.equal((feld - current).toFixed(1), diff.toFixed(1));
    }
    const { ppi, widthCm } = checkUpgrade("feld-38-wide", "27-4k");
    assert.deepEqual(ppi, { current: 163, feld: 146, changePct: -10 });
    assert.deepEqual(widthCm, { current: 61.6, feld: 90.5, diff: 28.9 });
  });

  it("opens with the conclusion and backs it with both densities", () => {
    const opening = { conviene: /^Conviene: /, depende: /^Depende de /, "no-conviene": /^No conviene: / };
    for (const { check } of everyUpgrade) {
      assert.match(check.headline, opening[check.verdict]);
      assert.doesNotMatch(check.headline, /\.$/);
      assert.ok(check.detail.includes(`de ${check.ppi.current} a ${check.ppi.feld} píxeles por pulgada`));
      assert.ok((check.detail.match(/\. |\.$/g) ?? []).length <= 2, "una o dos frases");
    }
  });

  it("says that Feld 27 is exactly four times a 27-inch QHD in the same size", () => {
    const check = checkUpgrade("feld-27", "27-1440p");
    const { horizontalPx, verticalPx } = PANEL_GEOMETRY["feld-27"];
    const today = getCurrentMonitorById("27-1440p");
    assert.equal(horizontalPx * verticalPx, today.horizontalPx * today.verticalPx * 4);
    assert.match(check.headline, /mismo tamaño.*doble de definición/);
    assert.match(check.detail, /exactamente cuatro veces más píxeles en el mismo tamaño/);
    assert.match(check.detail, /Todo ocupa lo mismo.*el doble de definición en cada dirección/);

    const claims = everyUpgrade.filter((item) => item.check.detail.includes("cuatro veces"));
    assert.deepEqual(claims.map(({ model, current }) => [model.id, current.id]), [["feld-27", "27-1440p"]]);
  });

  it("is honest with whoever already has a 27-inch 4K", () => {
    const same = checkUpgrade("feld-27", "27-4k");
    assert.match(same.detail, /^El tamaño es el mismo/);
    assert.match(same.detail, /letra chica/);
    assert.match(same.detail, /Si hoy el texto te alcanza, queda por comparar el color y la conexión\.$/);

    const wide = checkUpgrade("feld-38-wide", "27-4k");
    assert.match(plain(wide.detail), /^Bajás de 163 a 146 píxeles por pulgada\. A cambio ganás 28,9 cm de ancho/);
  });

  it("claims nothing about the colour or the cable of the other monitors, which it does not know", () => {
    for (const { check } of everyUpgrade) {
      const mention = /[^.]*(?:color|cable|conexión)[^.]*\./.exec(check.detail)?.[0] ?? "";
      if (mention) assert.match(mention, /queda por comparar el color y la conexión/);
    }
  });

  it("names the centimetres that are lost when the new one is narrower", () => {
    for (const [modelId, lost] of [["feld-27", "20,2"], ["feld-32-ref", "10,2"]] as const) {
      const check = checkUpgrade(modelId, "34-uwqhd");
      assert.match(check.headline, /ancho/);
      assert.ok(plain(check.detail).includes(`perdés ${lost} cm de ancho`), modelId);
    }
  });

  it("never claims a gain in width that is not there", () => {
    for (const { check } of everyUpgrade) {
      assert.equal(check.detail.toLowerCase().includes("ganás"), check.widthCm.diff >= 1);
      assert.equal(check.detail.includes("perdés"), check.widthCm.diff < -5);
    }
  });
});

describe("spec table", () => {
  const table = getSpecTable();
  const rows = table.flatMap((group) => group.rows);
  const values = (id: string) => {
    const found = rows.find((row) => row.id === id);
    assert.ok(found, id);
    return MODELS.map((model) => found.values[model.id].map(plain).join(", "));
  };

  it("groups every row the page needs", () => {
    assert.deepEqual(
      table.map((group) => [group.label, group.rows.map((row) => row.id)]),
      [
        ["Pantalla", ["size", "resolution", "ppi", "refresh", "panel", "zones"]],
        [
          "Luz y color",
          ["sustained-brightness", "peak-brightness", "contrast", "gamut", "delta-e", "bit-depth"],
        ],
        ["Conexión", ["ports", "charging"]],
        ["Cuerpo", ["dimensions", "weight", "stands", "portrait", "hood"]],
        ["Precio", ["base-price"]],
      ]
    );
    assert.equal(new Set(rows.map((row) => row.id)).size, rows.length);
    assert.equal(new Set(table.map((group) => group.id)).size, table.length);
  });

  it("shows the figures of the sheet, in Spanish format", () => {
    assert.deepEqual(values("size"), ["27″", "31,5″", "38″"]);
    assert.deepEqual(values("ppi"), ["218", "224", "146"]);
    assert.deepEqual(values("refresh"), ["60 Hz", "120 Hz", "120 Hz"]);
    assert.deepEqual(values("sustained-brightness"), ["600 nits", "1.000 nits", "550 nits"]);
    assert.deepEqual(values("peak-brightness"), ["600 nits", "1.600 nits", "800 nits"]);
    assert.deepEqual(values("delta-e"), ["ΔE < 1,2", "ΔE < 0,8", "ΔE < 1,0"]);
    assert.deepEqual(values("charging"), ["96 W", "140 W", "140 W"]);
    assert.deepEqual(values("dimensions"), [
      "61,3 × 35,2 × 2,8 cm",
      "71,3 × 40,8 × 3,1 cm",
      "90,5 × 39,1 × 3,3 cm",
    ]);
    assert.deepEqual(values("weight"), ["5,4 kg", "7,8 kg", "9,1 kg"]);
    assert.deepEqual(values("base-price"), ["USD 1.590", "USD 3.890", "USD 2.590"]);
  });

  it("never leaves a figure and its unit on different lines", () => {
    for (const { id, values: cells } of rows) {
      for (const cell of Object.values(cells).flat()) {
        assert.doesNotMatch(cell, /\d (?:[%×]|(?:cm|mm|kg|Hz|W|nits)(?![a-zá-ú]))|ΔE |[<>] \d/, `${id}: ${cell}`);
      }
    }
  });

  it("takes stands, rotation and hood from what each model accepts", () => {
    const [stands27, stands32, stands38] = values("stands");
    assert.equal(stands27, "Inclinable, Regulable en altura, Altura y giro, VESA, sin peana");
    assert.equal(stands32, stands27);
    assert.equal(stands38, "Inclinable, Regulable en altura, VESA, sin peana");
    assert.deepEqual(
      values("portrait").map((value) => value.startsWith("Sí")),
      MODELS.map((model) => model.supportsPivot)
    );
    assert.deepEqual(
      values("hood"),
      MODELS.map(({ id }) =>
        getModelById(id).compatibleAccessories.includes("color-hood") ? "Opcional" : "No disponible"
      )
    );
  });

  it("marks a row as different only when its three values are not identical", () => {
    for (const row of rows) {
      const [a, b, c] = MODELS.map((model) => row.values[model.id].join("\n"));
      assert.ok(a && b && c, row.id);
      assert.equal(row.differs, !(a === b && b === c), row.id);
    }
  });
});
