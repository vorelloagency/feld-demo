import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateBilling } from "../billing.ts";
import { ACCESSORIES, GLASS_OPTIONS, STAND_OPTIONS } from "../catalog.ts";
import { resolveConfiguration } from "../configurator.ts";
import { getProformaFileName, renderProformaPdf } from "../proforma-pdf.ts";
import { buildProforma, type Proforma } from "../proforma.ts";
import type { QuoteLine } from "../share.ts";

const PAGE_HEIGHT = 841.89;
const MARGIN = 56.69;

const configurations = [
  { modelId: "feld-32-ref", glassId: "nano", standId: "pro-pivot", accessoryIds: ["tb5-cable", "color-hood"] },
  { modelId: "feld-32-ref", glassId: "standard", standId: "pro-height", accessoryIds: ["tb5-cable", "light-bar"] },
  { modelId: "feld-27", glassId: "nano", standId: "pro-pivot", accessoryIds: ["tb5-cable", "color-hood"] },
  { modelId: "feld-27", glassId: "standard", standId: "vesa", accessoryIds: ["tb5-cable", "light-bar"] },
  { modelId: "feld-38-wide", glassId: "nano", standId: "pro-height", accessoryIds: ["tb5-cable", "light-bar"] },
] as const;
const fiveLines: QuoteLine[] = configurations.map((config) => ({
  config: resolveConfiguration(config).config,
  quantity: 10,
}));

const billing = {
  legalName: "Estudio Norte S.R.L.",
  taxId: "30-71234567-9",
  country: "Argentina",
  contactEmail: "compras@estudionorte.com",
};

function build(lines: readonly QuoteLine[], buyer = billing): Proforma {
  return buildProforma({
    lines,
    deliveryMode: "pickup",
    billing: buyer,
    issuedAt: new Date("2026-12-23T15:00:00Z"),
  });
}

const oneLine = build(fiveLines.slice(0, 1));
/** Los renglones que hacen falta para llenar varias hojas. */
const long: Proforma = {
  ...oneLine,
  lines: Array.from({ length: 34 }, (_, index) => ({
    ...oneLine.lines[0]!,
    description: `Renglón ${index + 1}`,
    details: oneLine.lines[0]!.details.slice(0, (index % 4) + 1),
  })),
};

interface PdfText {
  font: string;
  size: number;
  x: number;
  y: number;
  text: string;
}

const TEXT_OPERATOR =
  /BT \/(F[12]) ([\d.]+) Tf (-?[\d.]+) (-?[\d.]+) Td \(((?:\\.|[^\\()])*)\) Tj ET/g;

/** Lee el archivo como lo hace un lector: llega a cada objeto por la tabla `xref`. */
function readPdf(proforma: Proforma) {
  const file = Buffer.from(renderProformaPdf(proforma)).toString("latin1");

  const xrefOffset = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(file)?.[1]);
  const header = /^xref\n0 (\d+)\n/.exec(file.slice(xrefOffset));
  assert.ok(header, "startxref apunta a la tabla");
  const size = Number(header[1]);
  const table = file.slice(xrefOffset + header[0].length).slice(0, size * 20);
  const offsets = (table.match(/[\s\S]{20}/g) ?? []).map((entry, index) => {
    assert.match(entry, index === 0 ? /^0{10} 65535 f \n$/ : /^\d{10} 00000 n \n$/);
    return Number(entry.slice(0, 10));
  });
  assert.ok(file.startsWith(`trailer\n<< /Size ${size} `, xrefOffset + header[0].length + size * 20));

  const getObject = (number: number): string => {
    const start = `${number} 0 obj\n`;
    assert.ok(file.startsWith(start, offsets[number]), `el objeto ${number} está donde dice la tabla`);
    const from = offsets[number]! + start.length;
    return file.slice(from, file.indexOf("\nendobj\n", from));
  };

  const kids = /\/Kids \[([^\]]+)\]/.exec(getObject(2))?.[1] ?? "";
  const pages = [...kids.matchAll(/(\d+) 0 R/g)].map((kid) => {
    const contents = Number(/\/Contents (\d+) 0 R/.exec(getObject(Number(kid[1])))?.[1]);
    const stream = /^<< \/Length (\d+) >>\nstream\n([\s\S]*)\nendstream$/.exec(getObject(contents));
    assert.ok(stream, "cada hoja tiene su contenido");
    assert.equal(stream[2]!.length, Number(stream[1]), "el largo declarado es el real");
    return [...stream[2]!.matchAll(TEXT_OPERATOR)].map(
      ([, font, textSize, x, y, text]): PdfText => ({
        font: font!,
        size: Number(textSize),
        x: Number(x),
        y: Number(y),
        text: text!.replace(/\\(.)/g, "$1"),
      })
    );
  });

  return { file, size, getObject, pages, texts: pages.map((page) => page.map(({ text }) => text)) };
}

describe("proforma pdf", () => {
  it("is a PDF 1.4 whose xref table points at every object", () => {
    for (const proforma of [oneLine, build(fiveLines), long]) {
      const { file, size, getObject } = readPdf(proforma);
      assert.ok(file.startsWith("%PDF-1.4\n%"));
      assert.equal(file.match(/^\d+ 0 obj$/gm)?.length, size - 1);
      for (let number = 1; number < size; number++) assert.ok(getObject(number));
      assert.match(getObject(1), /\/Type \/Catalog/);
      assert.match(getObject(3), /\/BaseFont \/Helvetica \/Encoding \/WinAnsiEncoding/);
      assert.match(getObject(4), /\/BaseFont \/Helvetica-Bold \/Encoding \/WinAnsiEncoding/);
      assert.doesNotMatch(file, /undefined|NaN|\[object/);
    }
  });

  it("carries the title, the creator and a matching file name", () => {
    const info = readPdf(oneLine).getObject(5);
    assert.ok(info.includes(`/Title (Factura proforma ${oneLine.number})`));
    assert.ok(info.includes("/Creator (Feld)"));
    assert.equal(getProformaFileName(oneLine), `Proforma-Feld-${oneLine.number}.pdf`);
    assert.match(getProformaFileName(oneLine), /^Proforma-Feld-FP-20261223-[0-9A-F]{4}\.pdf$/);
  });

  it("prints everything the proforma says", () => {
    const proforma = build(fiveLines);
    const { texts } = readPdf(proforma);
    const printed = texts.flat().join(" ").replace(/\s+/g, " ");
    const expected = [
      proforma.number,
      proforma.issuedOn,
      proforma.validUntil,
      proforma.dispatch,
      ...proforma.seller,
      ...proforma.buyer,
      ...proforma.lines.flatMap(({ description, details }) => [description, ...details]),
      ...proforma.totals.map(({ label }) => label),
      ...proforma.notes,
    ];
    for (const text of expected) assert.ok(printed.includes(text.replace(/\s+/g, " ")), text);
    // 45.950 + 43.250 + 22.950 + 18.450 + 32.750 = 163.350, menos 8 %.
    assert.ok(printed.includes("Subtotal USD 163.350"));
    assert.ok(printed.includes("Descuento por cantidad \x96USD 13.068"));
    assert.ok(printed.includes("Total USD 150.282"));
  });

  it("writes accents and signs in WinAnsi, one byte each", () => {
    const { file } = readPdf(oneLine);
    for (const text of ["(V\xe1lida hasta)", "(Env\xedo)", "(P\xe1gina 1 de 1)"]) {
      assert.ok(file.includes(text), text);
    }
    const vesa = readPdf(build(fiveLines.slice(3, 4)));
    assert.ok(vesa.file.includes("(Montaje VESA 100 \xd7 100)"));
    assert.ok(file.includes("(\x96USD "), "el signo menos del descuento");
  });

  it("replaces what WinAnsi lacks and escapes what a PDF string cannot hold", () => {
    const { file, texts } = readPdf({
      ...oneLine,
      buyer: ["Compañía «Ñandú» (Sur) \\ Señal", "Łódź Ősz\u200b 株 ﬁn", "10 €\u202f\u00a0y\nmás"],
      lines: [{ ...oneLine.lines[0]!, description: "Monitor de 32″ −5°" }],
    });
    assert.ok(file.includes("(Compa\xf1\xeda \xab\xd1and\xfa\xbb \\(Sur\\) \\\\ Se\xf1al)"));
    assert.ok(texts[0]!.includes("L\xf3dz Osz ? fin"));
    assert.ok(texts[0]!.includes("10 \x80 y m\xe1s"));
    assert.ok(texts[0]!.includes('Monitor de 32" \x965\xb0'));
    assert.ok(texts[0]!.every((text) => !/[\u0000-\u001f\u007f\u00a0]/.test(text)));
  });

  it("lines up the amounts on the right", () => {
    const [page] = readPdf(build(fiveLines)).pages;
    const find = (text: string) => page!.find((item) => item.text === text)!;
    // Una cifra de Helvetica mide 0,556 em y el punto, 0,278: con una más, el importe empieza antes.
    const digit = 0.556 * 9.5;
    const point = 0.278 * 9.5;
    const lineTotal = find("USD 45.950");
    assert.ok(Math.abs(find("USD 0").x - lineTotal.x - (4 * digit + point)) < 0.02);
    assert.ok(Math.abs(find("USD 22.950").x - lineTotal.x) < 0.02);
    assert.ok(Math.abs(lineTotal.x - find("USD 163.350").x - digit) < 0.02);
  });

  it("fits five full lines on one page", () => {
    const { texts } = readPdf(build(fiveLines));
    assert.equal(texts.length, 1);
    assert.ok(texts[0]!.includes("P\xe1gina 1 de 1"));
  });

  it("continues on other pages with the number on top and the count at the foot", () => {
    const { pages, texts } = readPdf(long);
    assert.ok(pages.length > 2);

    const lines: string[] = [];
    texts.forEach((page, index) => {
      const heading = index === 0 ? "Factura proforma" : `Factura proforma ${long.number}`;
      assert.equal(page[0], heading);
      assert.ok(page.includes("Descripci\xf3n"), "cada hoja repite los títulos de la tabla");
      assert.equal(page.at(-1), `P\xe1gina ${index + 1} de ${pages.length}`);
      const own = page.filter((text) => text.startsWith("Rengl\xf3n "));
      assert.ok(own.length > 0, "ninguna hoja sale sin renglones");
      lines.push(...own);
      assert.equal(page.includes("Total"), index === pages.length - 1);
    });
    assert.deepEqual(lines, Array.from({ length: 34 }, (_, index) => `Rengl\xf3n ${index + 1}`));
  });

  it("keeps every text inside the margins and never one over another", () => {
    // Con cada cantidad de renglones la hoja se corta en otro lugar.
    for (let count = 1; count <= long.lines.length; count++) {
      const { pages } = readPdf({ ...long, lines: long.lines.slice(0, count) });
      for (const page of pages) {
        for (const { x, y, text } of page) {
          assert.ok(x >= MARGIN - 0.01 && x < 595.28 - MARGIN, text);
          assert.ok(y >= MARGIN - 0.01 && y <= PAGE_HEIGHT - MARGIN, text);
        }
        const spots = page.map(({ x, y }) => `${x} ${y}`);
        assert.equal(new Set(spots).size, spots.length);
      }

      const last = pages.at(-1)!;
      const total = last.find(({ text }) => text === "Total")!;
      const firstNote = last.find(({ text }) => text.startsWith("Precios en d\xf3lares"))!;
      assert.ok(total.y - firstNote.y > 24, `con ${count} renglones, el total no toca las notas`);
    }
  });

  it("has room for the longest buyer the form lets through", () => {
    // La W es la letra más ancha. El país y la razón social llegan justo al tope.
    const longest = {
      legalName: "W".repeat(200),
      taxId: "WWWWWWWWWWWWWWW12345",
      country: "W".repeat(200),
      contactEmail: `${"W".repeat(195)}@W.WW`,
    };
    assert.deepEqual(validateBilling(longest), { valid: true, errors: {} });

    const [page, ...others] = readPdf(build(fiveLines.slice(0, 1), longest)).pages;
    assert.equal(others.length, 0);
    for (const { y, text } of page!) assert.ok(y >= MARGIN - 0.01, text);
    const heading = page!.find(({ text }) => text === "Descripci\xf3n")!;
    const lastOfBuyer = page!.find(({ text }) => text.endsWith("@W.WW"))!;
    assert.ok(lastOfBuyer.y > heading.y);
  });

  it("splits long data into its column without losing a letter", () => {
    const contactEmail = `${"administracion.y.compras.".repeat(8)}@estudionorte.com`;
    const legalName = "Compañía Argentina de Producción y Posproducción Audiovisual del Sur, S.A.U.";
    const { texts } = readPdf(build(fiveLines.slice(0, 1), { ...billing, legalName, contactEmail }));
    assert.ok(texts[0]!.join("").includes(contactEmail));
    assert.ok(texts[0]!.join(" ").includes(legalName));
  });

  it("leaves the buyer out when there is no billing data", () => {
    const { texts } = readPdf({ ...oneLine, buyer: [] });
    assert.ok(texts[0]!.includes("Vendedor"));
    assert.ok(!texts[0]!.includes("Comprador"));
  });

  it("writes the same bytes for the same proforma", () => {
    assert.deepEqual(renderProformaPdf(oneLine), renderProformaPdf(build(fiveLines.slice(0, 1))));
  });

  it("has room for every option of the catalog in the first column", () => {
    for (const { name } of [...GLASS_OPTIONS, ...STAND_OPTIONS, ...ACCESSORIES]) {
      assert.ok(name.length <= 50, `«${name}» pisaría la cantidad`);
    }
  });
});
