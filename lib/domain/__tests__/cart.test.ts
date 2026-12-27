import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  FLAT_SHIPPING_USD,
  MAX_ITEM_QUANTITY,
  addItemToCart,
  calculateCartSummary,
  createDemoOrderCode,
  getEmailError,
  removeItemFromCart,
  replaceItemInCart,
  restoreCart,
  updateItemQuantity,
  validateCheckoutForm,
  type CartItem,
  type DeliveryMode,
} from "../cart.ts";
import { resolveConfiguration } from "../configurator.ts";

describe("cart", () => {
  it("groups identical configurations and caps quantity at MAX_ITEM_QUANTITY", () => {
    let items = addItemToCart([], { modelId: "feld-27", glassId: "standard", standId: "fixed" }, 1);
    items = addItemToCart(items, { modelId: "feld-27", glassId: "standard", standId: "fixed" }, 2);

    assert.equal(items.length, 1);
    assert.equal(items[0]?.quantity, 3);

    items = addItemToCart(items, { modelId: "feld-27", glassId: "standard", standId: "fixed" }, 20);
    assert.equal(items[0]?.quantity, MAX_ITEM_QUANTITY);
  });

  it("never lets a quantity that is not a number reach the totals", () => {
    const config = { modelId: "feld-27", standId: "fixed" } as const;
    for (const quantity of [NaN, 0, -4, 0.5]) {
      assert.equal(addItemToCart([], config, quantity)[0]?.quantity, 1, String(quantity));
      assert.equal(addItemToCart(addItemToCart([], config, 3), config, quantity)[0]?.quantity, 4, String(quantity));
    }

    const items = addItemToCart([], config, 3);
    const key = items[0]!.key;
    assert.equal(updateItemQuantity(items, key, NaN)[0]?.quantity, 1);
    assert.equal(updateItemQuantity(items, key, 2.9)[0]?.quantity, 2);
    assert.equal(updateItemQuantity(items, key, Infinity)[0]?.quantity, MAX_ITEM_QUANTITY);
    assert.deepEqual(updateItemQuantity(items, key, 0.5), []);
  });

  it("applies flat shipping below the threshold and waives it from there on", () => {
    const one27 = addItemToCart([], { modelId: "feld-27", glassId: "standard", standId: "fixed" }, 1);
    const summaryLow = calculateCartSummary(one27);

    assert.equal(summaryLow.itemCount, 1);
    assert.equal(summaryLow.subtotalUsd, 1590);
    assert.equal(summaryLow.hasStudioDiscount, false);
    assert.equal(summaryLow.shippingUsd, FLAT_SHIPPING_USD);
    assert.equal(summaryLow.freeShippingRemainingUsd, 410);
    assert.equal(summaryLow.totalUsd, 1635);

    const one32 = addItemToCart([], { modelId: "feld-32-ref", glassId: "standard", standId: "fixed" }, 1);
    const summaryHigh = calculateCartSummary(one32);

    assert.equal(summaryHigh.shippingUsd, 0);
    assert.equal(summaryHigh.freeShippingRemainingUsd, 0);
    assert.equal(summaryHigh.totalUsd, 3890);
  });

  it("always sets shippingUsd and freeShippingRemainingUsd to 0 for studio pickup", () => {
    const one27 = addItemToCart([], { modelId: "feld-27", glassId: "standard", standId: "fixed" }, 1);
    const pickupSummary = calculateCartSummary(one27, "pickup");

    assert.equal(pickupSummary.subtotalUsd, 1590);
    assert.equal(pickupSummary.shippingUsd, 0);
    assert.equal(pickupSummary.freeShippingRemainingUsd, 0);
    assert.equal(pickupSummary.totalUsd, 1590);

    const emptyPickup = calculateCartSummary([], "pickup");
    assert.equal(emptyPickup.shippingUsd, 0);
    assert.equal(emptyPickup.freeShippingRemainingUsd, 0);
  });

  it("activates 8% studio discount when total monitors >= 2", () => {
    let items = addItemToCart([], { modelId: "feld-27", glassId: "standard", standId: "fixed" }, 1);
    items = addItemToCart(items, { modelId: "feld-32-ref", glassId: "standard", standId: "fixed" }, 1);

    const summary = calculateCartSummary(items);
    assert.equal(summary.itemCount, 2);
    assert.equal(summary.subtotalUsd, 5480);
    assert.equal(summary.hasStudioDiscount, true);
    assert.equal(summary.studioDiscountUsd, Math.round(5480 * 0.08));
    assert.equal(summary.shippingUsd, 0);
    assert.equal(summary.totalUsd, 5480 - Math.round(5480 * 0.08));
  });

  it("updates quantity and removes item when quantity hits 0", () => {
    let items = addItemToCart([], { modelId: "feld-27", standId: "fixed" }, 2);
    const key = items[0]!.key;

    items = updateItemQuantity(items, key, 1);
    assert.equal(items[0]?.quantity, 1);

    items = updateItemQuantity(items, key, 0);
    assert.equal(items.length, 0);

    items = addItemToCart(items, { modelId: "feld-27", standId: "fixed" }, 1);
    items = removeItemFromCart(items, items[0]!.key);
    assert.equal(items.length, 0);
  });

  it("says what is missing in the checkout form and how to fix it", () => {
    const empty = validateCheckoutForm({
      fullName: " ",
      email: "",
      cityCountry: "",
      deliveryMode: "shipping",
    });
    assert.equal(empty.valid, false);
    assert.deepEqual(empty.errors, {
      fullName: "Falta tu nombre. Escribí nombre y apellido.",
      email: "Falta el correo. Escribilo completo, como nombre@empresa.com.",
      cityCountry:
        "Falta el destino del envío. Escribí ciudad y país, por ejemplo: Rosario, Argentina.",
    });

    for (const email of [
      "ana",
      "ana@",
      "ana@estudio",
      "ana torres@estudio.com",
      "@estudio.com",
      "ana@estudio..com",
      "ana@estudio.com.",
      "ana@estudio.com,",
      "ana@estudio.com;leo@estudio.com",
      "<ana@estudio.com>",
    ]) {
      const { errors } = validateCheckoutForm({
        fullName: "Ana Torres",
        email,
        cityCountry: "Rosario, Argentina",
        deliveryMode: "shipping",
      });
      assert.deepEqual(Object.keys(errors), ["email"], email);
      assert.match(errors.email ?? "", /^Revisá el correo/);
    }
  });

  it("accepts the addresses people do have", () => {
    for (const email of [
      " ana@estudio.com ",
      "ana.torres+web@correo.estudio.com.ar",
      "ANA_TORRES@estudio.co",
      "ñandú@estudio.design",
      "ana@xn--estdio-8va.xn--p1ai",
      "संपर्क@डाटामेल.भारत",
    ]) {
      assert.equal(getEmailError(email), null, email);
    }
  });

  it("asks for the city only when there is something to ship", () => {
    const form = { fullName: "Ana Torres", email: " ana@estudio.com ", cityCountry: "" };
    assert.deepEqual(validateCheckoutForm({ ...form, deliveryMode: "pickup" }), {
      valid: true,
      errors: {},
    });
    assert.deepEqual(
      Object.keys(validateCheckoutForm({ ...form, deliveryMode: "shipping" }).errors),
      ["cityCountry"]
    );
  });

  it("asks for the delivery mode when the form arrives without one", () => {
    const { valid, errors } = validateCheckoutForm({
      fullName: "Ana Torres",
      email: "ana@estudio.com",
      cityCountry: "",
      deliveryMode: "" as DeliveryMode,
    });
    assert.equal(valid, false);
    assert.match(errors.deliveryMode ?? "", /^Falta la entrega\. Elegí /);
  });

  it("generates deterministic demo order codes", () => {
    assert.match(createDemoOrderCode(new Date(2027, 5, 1)), /^FLD-2027-\d{4}$/);
  });
});

describe("restoreCart", () => {
  const config = { modelId: "feld-27", glassId: "nano", standId: "fixed", accessoryIds: ["tb5-cable"] };

  it("gives back the same cart it stored", () => {
    let items = addItemToCart([], { modelId: "feld-32-ref", accessoryIds: ["light-bar"] }, 2);
    items = addItemToCart(items, { modelId: "feld-38-wide", standId: "vesa" }, 1);
    assert.deepEqual(restoreCart(JSON.parse(JSON.stringify(items))), items);
  });

  it("returns an empty cart when the stored data has another shape", () => {
    for (const raw of [null, undefined, 42, true, "[]", {}, { items: [{ config, quantity: 1 }] }]) {
      assert.deepEqual(restoreCart(raw), [], JSON.stringify(raw));
    }
  });

  it("skips what it does not recognize and keeps the rest", () => {
    const restored = restoreCart([
      null,
      7,
      "feld-27",
      [],
      {},
      { config: null, quantity: 1 },
      { config: "feld-27", quantity: 1 },
      { config: { ...config, modelId: "feld-99" }, quantity: 1 },
      { config: { ...config, modelId: "__proto__" }, quantity: 1 },
      { config: { ...config, glassId: "laser" }, quantity: 1 },
      { config: { ...config, standId: undefined }, quantity: 1 },
      { config, quantity: 1 },
    ]);
    assert.equal(restored.length, 1);
    assert.deepEqual(restored[0]?.config, config);
  });

  it("ignores the stored price and key", () => {
    const [item] = restoreCart([{ key: "otra", config, unitPriceUsd: 1, quantity: 1 }]);
    assert.equal(item?.unitPriceUsd, 1590 + 250 + 95);
    assert.equal(item?.key, resolveConfiguration(item!.config).configKey);
  });

  it("keeps the quantity between 1 and the maximum, and drops what is not a quantity", () => {
    const quantities = [
      [1, 1],
      [2.9, 2],
      [999, MAX_ITEM_QUANTITY],
      [Infinity, MAX_ITEM_QUANTITY],
      [0, undefined],
      [-3, undefined],
      [NaN, undefined],
      ["2", undefined],
      [null, undefined],
      [undefined, undefined],
    ];
    for (const [quantity, expected] of quantities) {
      assert.equal(restoreCart([{ config, quantity }])[0]?.quantity, expected, String(quantity));
    }
  });

  it("merges repeated configurations, whatever the order of their accessories", () => {
    const withBoth = (accessoryIds: string[], quantity: number) => ({
      config: { ...config, accessoryIds },
      quantity,
    });
    const merged = restoreCart([
      withBoth(["tb5-cable", "light-bar"], 2),
      withBoth(["light-bar", "tb5-cable", "light-bar"], 3),
    ]);
    assert.equal(merged.length, 1);
    assert.equal(merged[0]?.quantity, 5);

    const capped = restoreCart([withBoth([], 7), withBoth([], 7)]);
    assert.equal(capped[0]?.quantity, MAX_ITEM_QUANTITY);
  });

  it("drops unknown accessories and resolves combinations that no longer exist", () => {
    const [unknown] = restoreCart([
      { config: { ...config, accessoryIds: ["tb5-cable", "webcam", 3, null] }, quantity: 1 },
    ]);
    assert.deepEqual(unknown?.config.accessoryIds, ["tb5-cable"]);

    const [notAList] = restoreCart([{ config: { ...config, accessoryIds: "tb5-cable" }, quantity: 1 }]);
    assert.deepEqual(notAList?.config.accessoryIds, []);

    const [wide] = restoreCart([
      {
        config: {
          modelId: "feld-38-wide",
          glassId: "standard",
          standId: "pro-pivot",
          accessoryIds: ["color-hood"],
        },
        quantity: 1,
      },
    ]);
    assert.equal(wide?.config.standId, "pro-height");
    assert.deepEqual(wide?.config.accessoryIds, []);
    assert.equal(wide?.unitPriceUsd, 2590 + 180);
  });
});

describe("replaceItemInCart", () => {
  const feld27 = { modelId: "feld-27", glassId: "standard", standId: "fixed", accessoryIds: [] } as const;
  const feld32 = { ...feld27, modelId: "feld-32-ref" } as const;
  const feld38 = { ...feld27, modelId: "feld-38-wide" } as const;
  const items = [feld27, feld32, feld38].reduce<CartItem[]>((cart, config) => addItemToCart(cart, config, 2), []);
  const [first, second] = items.map(({ key }) => key) as [string, string];
  const models = (cart: readonly CartItem[]) => cart.map(({ config }) => config.modelId);

  it("changes the line in place and prices it again", () => {
    const next = replaceItemInCart(items, second, { ...feld32, glassId: "nano" }, 3);
    assert.deepEqual(models(next), ["feld-27", "feld-32-ref", "feld-38-wide"]);
    assert.equal(next[1]?.config.glassId, "nano");
    assert.equal(next[1]?.unitPriceUsd, 3890 + 250);
    assert.equal(next[1]?.quantity, 3, "la cantidad se reemplaza, no se suma");
    assert.notEqual(next[1]?.key, second);
  });

  it("keeps the line when only the quantity changes", () => {
    const next = replaceItemInCart(items, first, feld27, 5);
    assert.equal(next[0]?.key, first);
    assert.equal(next[0]?.quantity, 5);
  });

  it("joins two lines that end up with the same configuration, up to the maximum", () => {
    const next = replaceItemInCart(items, first, feld38, 4);
    assert.deepEqual(models(next), ["feld-38-wide", "feld-32-ref"]);
    assert.equal(next[0]?.quantity, 4 + 2);
    assert.equal(replaceItemInCart(items, first, feld38, MAX_ITEM_QUANTITY)[0]?.quantity, MAX_ITEM_QUANTITY);
  });

  it("adds the configuration when the line is no longer there", () => {
    const next = replaceItemInCart(items.slice(1), first, feld27, 1);
    assert.deepEqual(models(next), ["feld-32-ref", "feld-38-wide", "feld-27"]);
  });

  it("does not touch the cart it receives", () => {
    const before = structuredClone(items);
    replaceItemInCart(items, first, feld38, 4);
    assert.deepEqual(items, before);
  });
});
