import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_BILLING } from "../billing.ts";
import { addItemToCart, calculateCartSummary, type CartItem, type DeliveryMode } from "../cart.ts";
import { resolveConfiguration } from "../configurator.ts";
import { buildProforma } from "../proforma.ts";
import type { QuoteLine } from "../share.ts";

const issuedAt = new Date("2026-12-23T15:00:00Z");
const reference: QuoteLine = {
  config: resolveConfiguration({
    modelId: "feld-32-ref",
    glassId: "nano",
    standId: "pro-height",
    accessoryIds: ["tb5-cable", "light-bar"],
  }).config,
  quantity: 2,
};
const basic: QuoteLine = {
  config: resolveConfiguration({ modelId: "feld-27", glassId: "standard", standId: "fixed" }).config,
  quantity: 1,
};
const billing = {
  legalName: " Estudio Norte S.R.L. ",
  taxId: "30-71234567-9",
  country: "Argentina",
  contactEmail: "compras@estudionorte.com",
};

function build(lines: readonly QuoteLine[], deliveryMode: DeliveryMode = "shipping") {
  return buildProforma({ lines, deliveryMode, billing: null, issuedAt });
}

describe("proforma", () => {
  it("has the same totals as the cart, with and without discount, shipped or picked up", () => {
    for (const lines of [[basic], [reference], [reference, basic]]) {
      for (const deliveryMode of ["shipping", "pickup"] as const) {
        const items = lines.reduce<CartItem[]>(
          (cart, { config, quantity }) => addItemToCart(cart, config, quantity),
          []
        );
        const summary = calculateCartSummary(items, deliveryMode);
        const { totals, totalUsd } = build(lines, deliveryMode);

        assert.deepEqual(totals, [
          { label: "Subtotal", amountUsd: summary.subtotalUsd },
          ...(summary.hasStudioDiscount
            ? [{ label: "Descuento por cantidad", amountUsd: -summary.studioDiscountUsd }]
            : []),
          { label: "Envío", amountUsd: summary.shippingUsd },
          { label: "Total", amountUsd: summary.totalUsd },
        ]);
        assert.equal(totalUsd, summary.totalUsd);
      }
    }
  });

  it("adds up to the numbers a buyer would check by hand", () => {
    // 1.590, sin descuento, más 45 de envío. Con retiro, sin envío.
    assert.equal(build([basic]).totalUsd, 1635);
    assert.equal(build([basic], "pickup").totalUsd, 1590);

    // 2 × (3.890 + 250 + 180 + 95 + 160) = 9.150, menos 8 %.
    const { lines, totals, totalUsd } = build([reference]);
    assert.equal(lines[0]?.unitUsd, 4575);
    assert.equal(lines[0]?.totalUsd, 9150);
    assert.equal(totalUsd, 9150 - 732);
    const partials = totals.slice(0, -1).reduce((sum, { amountUsd }) => sum + amountUsd, 0);
    assert.equal(partials, totalUsd);
  });

  it("describes each line with the names of the catalog", () => {
    const { lines } = build([reference, basic]);
    assert.deepEqual(
      lines.map(({ description, details, quantity }) => ({ description, details, quantity })),
      [
        {
          description: "Monitor Feld 32 Reference",
          details: [
            "Vidrio nano-texturizado",
            "Peana regulable en altura",
            "Cable Thunderbolt 5 de 2\u00a0m",
            "Barra de luz",
          ],
          quantity: 2,
        },
        {
          description: "Monitor Feld 27",
          details: ["Vidrio estándar", "Peana inclinable"],
          quantity: 1,
        },
      ]
    );
  });

  it("joins repeated lines, like the cart", () => {
    const { lines } = build([basic, basic]);
    assert.equal(lines.length, 1);
    assert.equal(lines[0]?.quantity, 2);
  });

  it("numbers the same order on the same day always the same way", () => {
    const { number } = build([reference, basic]);
    assert.match(number, /^FP-20261223-[0-9A-F]{4}$/);
    assert.equal(build([reference, basic]).number, number);
    assert.equal(build([basic, reference]).number, number, "el orden no cambia la compra");
    assert.notEqual(build([reference, basic], "pickup").number, number, "la entrega es parte del pedido")

    const others = [
      build([reference]),
      build([basic]),
      build([{ ...reference, quantity: 3 }, basic]),
      build([{ ...reference, config: { ...reference.config, glassId: "standard" } }, basic]),
    ].map((proforma) => proforma.number);
    assert.equal(new Set([number, ...others]).size, 5);
  });

  it("uses the date of Buenos Aires, wherever it runs", () => {
    const at = (date: string) =>
      buildProforma({ lines: [basic], deliveryMode: "shipping", billing: null, issuedAt: new Date(date) });

    const lateNight = at("2026-12-24T02:59:59Z");
    assert.equal(lateNight.issuedOn, "23 de diciembre de 2026");
    assert.ok(lateNight.number.startsWith("FP-20261223-"));
    assert.equal(lateNight.validUntil, "7 de enero de 2027");

    const nextDay = at("2026-12-24T03:00:00Z");
    assert.equal(nextDay.issuedOn, "24 de diciembre de 2026");
    assert.ok(nextDay.number.startsWith("FP-20261224-"));

    const earlyInTheYear = at("2027-02-03T12:00:00Z");
    assert.equal(earlyInTheYear.issuedOn, "3 de febrero de 2027");
    assert.ok(earlyInTheYear.number.startsWith("FP-20270203-"));
    assert.equal(earlyInTheYear.validUntil, "18 de febrero de 2027");
  });

  it("shows the buyer only when there is billing data", () => {
    const withBilling = (value: typeof billing | null) =>
      buildProforma({ lines: [basic], deliveryMode: "shipping", billing: value, issuedAt }).buyer;
    assert.deepEqual(withBilling(billing), [
      "Estudio Norte S.R.L.",
      "Identificación fiscal: 30-71234567-9",
      "Argentina",
      "compras@estudionorte.com",
    ]);
    assert.deepEqual(withBilling(null), []);
    assert.deepEqual(withBilling(EMPTY_BILLING), []);
    assert.deepEqual(withBilling({ ...EMPTY_BILLING, country: "Chile" }), ["Chile"]);
  });

  it("tells when the order leaves and how it is delivered", () => {
    const dispatch = (...args: Parameters<typeof build>) => build(...args).dispatch.replaceAll("\u00a0", " ");
    assert.equal(dispatch([basic]), "Sale en 3 a 5 días hábiles");
    assert.equal(dispatch([reference]), "Sale en 10 a 12 días hábiles");
    assert.equal(
      dispatch([reference, basic]),
      "Sale en 3 a 5 días hábiles; con vidrio nano-texturizado, en 10 a 12"
    );
    assert.equal(dispatch([basic], "pickup"), "Retiro en el estudio. Listo en 3 a 5 días hábiles");
  });

  it("states the terms and that the document has no commercial value", () => {
    const { notes, seller } = build([basic]);
    assert.match(notes[0] ?? "", /dólares estadounidenses, sin impuestos/);
    for (const start of ["Despacho: ", "Garantía: ", "Devolución: "]) {
      assert.equal(notes.filter((note) => note.startsWith(start)).length, 1, start);
    }
    assert.equal(
      notes.at(-1),
      "Feld es una marca conceptual de Vorello. Este documento no tiene validez comercial."
    );
    assert.deepEqual(seller, ["Feld, marca conceptual de Vorello"]);
  });
});
