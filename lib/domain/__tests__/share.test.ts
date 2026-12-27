import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MAX_ITEM_QUANTITY, addItemToCart, calculateCartSummary } from "../cart.ts";
import { ACCESSORIES, GLASS_OPTIONS, MODELS, STAND_OPTIONS } from "../catalog.ts";
import {
  parseConfigFromSearchParams,
  resolveConfiguration,
  type MonitorConfiguration,
} from "../configurator.ts";
import { formatUsd } from "../format.ts";
import {
  buildApprovalEmail,
  buildApprovalPath,
  buildConfigurePath,
  buildProformaPath,
  linesToSearchParams,
  parseLinesFromSearchParams,
  readApprovalParams,
} from "../share.ts";

const reference = resolveConfiguration({
  modelId: "feld-32-ref",
  glassId: "nano",
  standId: "pro-height",
  accessoryIds: ["tb5-cable", "light-bar"],
}).config;
const basic = resolveConfiguration({
  modelId: "feld-27",
  glassId: "standard",
  standId: "fixed",
}).config;

/** Todas las configuraciones distintas que se pueden comprar. */
const everyConfig = [
  ...new Map(
    MODELS.flatMap(({ id: modelId }) =>
      GLASS_OPTIONS.flatMap(({ id: glassId }) =>
        STAND_OPTIONS.flatMap(({ id: standId }) =>
          [[], ...ACCESSORIES.map(({ id }) => [id])].map((accessoryIds) =>
            resolveConfiguration({ modelId, glassId, standId, accessoryIds })
          )
        )
      )
    ).map(({ configKey, config }) => [configKey, config] as const)
  ).values(),
];

const readPath = (path: string) => new URL(path, "https://feld.test").searchParams;
const parseItem = (item: string) => parseLinesFromSearchParams(new URLSearchParams([["item", item]]));

describe("quote links", () => {
  it("writes one readable item per line", () => {
    const lines = [
      { config: reference, quantity: 2 },
      { config: basic, quantity: 1 },
    ];
    assert.equal(
      buildProformaPath(lines),
      "/proforma?item=feld-32-ref~nano~pro-height~tb5-cable,light-bar~2&item=feld-27~standard~fixed~~1"
    );
    assert.deepEqual(parseLinesFromSearchParams(readPath(buildProformaPath(lines))), lines);
  });

  it("round-trips every configuration and quantity", () => {
    assert.ok(everyConfig.length > 50);
    everyConfig.forEach((config, index) => {
      const lines = [{ config, quantity: (index % MAX_ITEM_QUANTITY) + 1 }];
      assert.deepEqual(parseLinesFromSearchParams(linesToSearchParams(lines)), lines);
    });
  });

  it("reads the plain record that Next gives to pages, encoded or not", () => {
    const item = "feld-27~standard~fixed~~3";
    const expected = [{ config: basic, quantity: 3 }];
    assert.deepEqual(parseLinesFromSearchParams({ item }), expected);
    assert.deepEqual(parseLinesFromSearchParams({ item: [item], otro: "x" }), expected);
    assert.deepEqual(
      parseLinesFromSearchParams(new URLSearchParams(`item=${encodeURIComponent(item)}`)),
      expected
    );
    assert.deepEqual(
      parseLinesFromSearchParams(new URLSearchParams("item=feld-27%7Estandard%7Efixed%7E%7E3")),
      expected
    );
    assert.deepEqual(parseLinesFromSearchParams({}), []);
    assert.deepEqual(parseLinesFromSearchParams({ item: undefined }), []);
    assert.deepEqual(parseLinesFromSearchParams(new URLSearchParams()), []);
  });

  it("drops lines it cannot trust", () => {
    const hostile = [
      "",
      "~~~~",
      "feld-27",
      "feld-27~standard~fixed~2",
      "feld-27~standard~fixed~~2~extra",
      "feld-99~standard~fixed~~1",
      "feld-27~laser~fixed~~1",
      "feld-27~standard~trono~~1",
      "__proto__~constructor~toString~~1",
      "<script>alert(1)</script>~standard~fixed~~1",
      "FELD-27~standard~fixed~~1",
      "feld-27~standard~fixed~~",
      "feld-27~standard~fixed~~0",
      "feld-27~standard~fixed~~-4",
      "feld-27~standard~fixed~~dos",
      "feld-27~standard~fixed~~NaN",
    ];
    for (const item of hostile) assert.deepEqual(parseItem(item), [], item);
  });

  it("keeps the quantity within the limits of the cart", () => {
    const readQuantity = (raw: string) => parseItem(`feld-27~standard~fixed~~${raw}`)[0]?.quantity;
    assert.equal(readQuantity("10"), 10);
    assert.equal(readQuantity("11"), MAX_ITEM_QUANTITY);
    assert.equal(readQuantity("999999999999"), MAX_ITEM_QUANTITY);
    assert.equal(readQuantity("Infinity"), MAX_ITEM_QUANTITY);
    assert.equal(readQuantity("2.9"), 2);
  });

  it("resolves what cannot be built and ignores accessories it does not know", () => {
    const [clash] = parseItem("feld-32-ref~standard~fixed~color-hood,light-bar~1");
    assert.deepEqual(clash?.config.accessoryIds, ["light-bar"]);

    const [wide] = parseItem("feld-38-wide~standard~pro-pivot~color-hood~1");
    assert.equal(wide?.config.standId, "pro-height");
    assert.deepEqual(wide?.config.accessoryIds, []);

    const [unknown] = parseItem("feld-27~standard~fixed~webcam,tb5-cable,__proto__~1");
    assert.deepEqual(unknown?.config.accessoryIds, ["tb5-cable"]);
  });

  it("joins repeated lines", () => {
    const repeated = parseLinesFromSearchParams({
      item: ["feld-27~standard~fixed~~2", "feld-27~standard~fixed~~3"],
    });
    assert.deepEqual(repeated, [{ config: basic, quantity: 5 }]);

    const flood = Array.from({ length: 20_000 }, () => "feld-27~standard~fixed~~1");
    assert.deepEqual(parseLinesFromSearchParams({ item: flood }), [
      { config: basic, quantity: MAX_ITEM_QUANTITY },
    ]);
  });

  it("brings back the whole order, even with every configuration of the catalog", () => {
    const lines = everyConfig.map((config, index) => ({ config, quantity: (index % 10) + 1 }));
    assert.deepEqual(parseLinesFromSearchParams(readPath(buildProformaPath(lines))), lines);
  });

  it("only carries catalog ids and quantities", () => {
    const line = { config: reference, quantity: 2, legalName: "Estudio Norte", taxId: "30-71234567-9" };
    assert.match(buildProformaPath([line]), /^\/proforma\?item=[a-z0-9~,-]+$/);
  });
});

describe("configurator links", () => {
  it("opens with everything already chosen, and stays short with a single unit", () => {
    assert.equal(buildConfigurePath(basic), "/configurar?model=feld-27");
    assert.equal(
      buildConfigurePath(reference, 3),
      "/configurar?model=feld-32-ref&glass=nano&stand=pro-height&acc=tb5-cable,light-bar&cant=3"
    );
  });

  it("remembers which line of the cart is being changed", () => {
    for (const [line] of everyConfig.map((config) => addItemToCart([], config, 2))) {
      const params = readPath(buildConfigurePath(basic, 2, line!.key));
      assert.equal(params.get("editar"), line!.key);
      assert.deepEqual(parseConfigFromSearchParams(params).config, basic);
      assert.deepEqual(readApprovalParams(params), { forApproval: false, quantity: 2 });
    }
  });
});

describe("approval links", () => {
  it("opens the configurator with the same configuration and quantity", () => {
    const path = buildApprovalPath(reference, 2);
    assert.equal(
      path,
      "/configurar?model=feld-32-ref&glass=nano&stand=pro-height&acc=tb5-cable,light-bar&cant=2&para=aprobar"
    );

    for (const config of everyConfig) {
      const params = readPath(buildApprovalPath(config, 4));
      const resolved = parseConfigFromSearchParams(params);
      assert.deepEqual(resolved.config, config);
      assert.deepEqual(resolved.conflicts, []);
      assert.deepEqual(readApprovalParams(params), { forApproval: true, quantity: 4 });
    }
  });

  it("falls back to one unit when the quantity makes no sense", () => {
    const readQuantity = (cant?: string | string[]) => readApprovalParams({ cant }).quantity;
    for (const cant of [undefined, "", "0", "-3", "dos", "NaN", []]) {
      assert.equal(readQuantity(cant), 1, String(cant));
    }
    assert.equal(readQuantity("99"), MAX_ITEM_QUANTITY);
    assert.equal(readQuantity("3.7"), 3);
    assert.equal(readQuantity(["5", "8"]), 5);
  });

  it("is for approval only when the link says so", () => {
    assert.equal(readApprovalParams({ para: "aprobar" }).forApproval, true);
    for (const para of [undefined, "", "APROBAR", "aprobar-ya"]) {
      assert.equal(readApprovalParams({ para }).forApproval, false, String(para));
    }
  });
});

describe("approval email", () => {
  const url = `https://feld.test${buildApprovalPath(reference, 2)}`;
  const getTotal = (config: MonitorConfiguration, quantity: number) =>
    formatUsd(calculateCartSummary(addItemToCart([], config, quantity)).totalUsd);

  it("sums up the configuration, the quantity and the total, with the link", () => {
    const { subject, body } = buildApprovalEmail({ url, config: reference, quantity: 2 });
    const lines = body.split("\r\n");

    assert.equal(subject, "Para aprobar: 2 monitores Feld 32 Reference");
    assert.ok(lines.includes(url), "el enlace va solo en su renglón");
    for (const name of [
      "Vidrio nano-texturizado",
      "Peana regulable en altura",
      "Cable Thunderbolt 5 de 2\u00a0m",
      "Barra de luz",
    ]) {
      assert.ok(lines.includes(`- ${name}`), name);
    }
    assert.ok(body.includes(`comprar 2 monitores Feld 32 Reference. El total es ${getTotal(reference, 2)}`));
    assert.ok(body.includes("descuento por cantidad"));
    assert.ok(body.includes("los impuestos van aparte"));
  });

  it("speaks of one monitor in singular and without a discount", () => {
    const { subject, body } = buildApprovalEmail({ url, config: basic, quantity: 1 });
    assert.equal(subject, "Para aprobar: 1 monitor Feld 27");
    assert.ok(body.includes(`El total es ${getTotal(basic, 1)}, con envío incluido;`));
    assert.ok(!body.includes("descuento"));
  });

  it("is plain text, ready for mailto", () => {
    const { subject, body } = buildApprovalEmail({ url, config: reference, quantity: 2 });
    assert.doesNotMatch(subject, /[\r\n]/);
    assert.doesNotMatch(body, /[^\r]\n|<|%0|undefined/);
  });
});
