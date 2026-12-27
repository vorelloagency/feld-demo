import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MODELS } from "../catalog.ts";
import {
  CONDITIONS,
  formatDispatch,
  formatOrderDispatch,
  getConditionById,
  getDispatchEstimate,
  type ConditionId,
} from "../conditions.ts";
import { resolveConfiguration } from "../configurator.ts";

const standard = resolveConfiguration({ modelId: "feld-27", glassId: "standard" }).config;
const nano = resolveConfiguration({ modelId: "feld-27", glassId: "nano" }).config;

const plain = (text: string) => text.replaceAll("\u00a0", " ");

describe("conditions", () => {
  it("dispatches in 3 to 5 days, and in 10 to 12 with nano glass, whatever the model", () => {
    for (const { id: modelId } of MODELS) {
      const quick = getDispatchEstimate(resolveConfiguration({ modelId, glassId: "standard" }).config);
      assert.deepEqual([quick.minBusinessDays, quick.maxBusinessDays, quick.reason], [3, 5, null]);

      const slow = getDispatchEstimate(resolveConfiguration({ modelId, glassId: "nano" }).config);
      assert.deepEqual([slow.minBusinessDays, slow.maxBusinessDays], [10, 12]);
      assert.match(slow.reason ?? "", /vidrio nano-texturizado se hace a pedido/);
    }
  });

  it("writes the dispatch estimate as a sentence", () => {
    assert.equal(formatDispatch(getDispatchEstimate(standard)), "Sale en 3\u00a0a\u00a05 días hábiles");
    assert.equal(plain(formatDispatch(getDispatchEstimate(nano))), "Sale en 10 a 12 días hábiles");
    assert.equal(plain(formatDispatch(getDispatchEstimate(nano), "pickup")), "Listo en 10 a 12 días hábiles");
  });

  it("gives both estimates when an order mixes glasses", () => {
    assert.equal(plain(formatOrderDispatch([standard, standard])), "Sale en 3 a 5 días hábiles");
    assert.equal(plain(formatOrderDispatch([nano])), "Sale en 10 a 12 días hábiles");
    assert.equal(
      plain(formatOrderDispatch([nano, standard])),
      "Sale en 3 a 5 días hábiles; con vidrio nano-texturizado, en 10 a 12"
    );
    assert.equal(
      plain(formatOrderDispatch([nano, standard], "pickup")),
      "Listo en 3 a 5 días hábiles; con vidrio nano-texturizado, en 10 a 12"
    );
    assert.equal(plain(formatOrderDispatch([])), "Sale en 3 a 5 días hábiles");
  });

  it("covers the five conditions with the agreed terms", () => {
    assert.deepEqual(
      CONDITIONS.map(({ id }) => id),
      ["garantia", "pixeles", "devolucion", "despacho", "impuestos"]
    );
    const read = (id: ConditionId) => {
      const { summary, detail } = getConditionById(id);
      return plain(`${summary} ${detail}`);
    };
    assert.match(read("garantia"), /3 años.*panel incluido.*reemplazo antes de que devuelvas/);
    assert.match(read("pixeles"), /un solo píxel siempre encendido.*Apagados, a partir de tres/);
    assert.match(read("devolucion"), /30 días corridos.*aunque ya lo hayas usado.*en su caja.*lo pagamos nosotros/);
    assert.match(read("despacho"), /3 a 5 días hábiles.*nano-texturizado, 10 a 12.*a pedido/);
    assert.match(read("impuestos"), /no incluyen impuestos.*en la factura/);
    assert.ok(!read("impuestos").includes("%"), "no se citan alícuotas");
  });

  it("keeps the voice of the brand: no exclamations and no long dashes", () => {
    for (const { title, summary, detail } of CONDITIONS) {
      assert.ok(title && summary.endsWith(".") && detail.endsWith("."), title);
      assert.doesNotMatch(title + summary + detail, /[!¡—]/);
    }
  });
});
