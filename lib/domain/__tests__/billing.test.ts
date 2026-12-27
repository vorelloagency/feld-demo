import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_BILLING, validateBilling } from "../billing.ts";

const billing = {
  legalName: "Estudio Norte S.R.L.",
  taxId: "30-71234567-9",
  country: "Argentina",
  contactEmail: "compras@estudionorte.com",
};

describe("billing", () => {
  it("accepts tax ids from different countries", () => {
    const taxIds = {
      "CUIT de Argentina": "30-71234567-9",
      "RUT de Chile": "76.123.456-K",
      "RUT de Uruguay": "21 123456 0019",
      "NIT de Colombia": "900.123.456-7",
      "RFC de México": "ABC010203AB1",
      "RFC con Ñ": "ÑAÑ010203AB1",
      "RFC con &": "B&C010203AB1",
      "RUC de Perú": "20123456789",
      "CNPJ de Brasil": "12.345.678/0001-95",
      "VAT de España": "ESB12345678",
      "VAT de Austria": "ATU12345678",
      "EIN de Estados Unidos": "12-3456789",
      "UID de Suiza, 20 caracteres": "CHE-123.456.789 MWST",
      "con espacios de más alrededor": "  CHE-123.456.789 MWST ",
      "el más corto": "A12345",
    };
    for (const [name, taxId] of Object.entries(taxIds)) {
      assert.deepEqual(validateBilling({ ...billing, taxId }), { valid: true, errors: {} }, name);
    }
  });

  it("rejects what cannot be a tax id", () => {
    const taxIds = {
      "muy corto": "12345",
      "sin números": "ABCDEFGH",
      "con cuatro números": "ABC-1234",
      "más de 20 caracteres": "123456789012345678901",
      "con otros signos": "30_71234567_9",
      "con código": "<b>12345</b>",
      "en dos renglones": "30-71234567\n9",
    };
    for (const [name, taxId] of Object.entries(taxIds)) {
      const { valid, errors } = validateBilling({ ...billing, taxId });
      assert.equal(valid, false, name);
      assert.deepEqual(Object.keys(errors), ["taxId"], name);
      assert.match(errors.taxId ?? "", /^Revisá la identificación fiscal: entre 6 y 20 caracteres/);
    }
  });

  it("says what is missing in each field", () => {
    const { valid, errors } = validateBilling(EMPTY_BILLING);
    assert.equal(valid, false);
    assert.deepEqual(Object.keys(errors), ["legalName", "taxId", "country", "contactEmail"]);
    for (const message of Object.values(errors)) assert.match(message, /^Falta /);
  });

  it("stops a text that was pasted by mistake", () => {
    const words = (length: number) => "Estudio Norte ".repeat(length).slice(0, length - 1) + "a";
    for (const field of ["legalName", "country"] as const) {
      assert.deepEqual(validateBilling({ ...billing, [field]: ` ${words(200)} ` }).errors, {}, field);
      const { valid, errors } = validateBilling({ ...billing, [field]: words(201) });
      assert.equal(valid, false);
      assert.deepEqual(Object.keys(errors), [field]);
      assert.match(errors[field] ?? "", /^Tiene más de 200 caracteres\. Revisá /);
    }
    const contactEmail = `${"a".repeat(200)}@estudionorte.com`;
    assert.deepEqual(Object.keys(validateBilling({ ...billing, contactEmail }).errors), ["contactEmail"]);
  });

  it("does not claim to have verified anything", () => {
    const messages = [EMPTY_BILLING, { ...billing, taxId: "x" }].flatMap((input) =>
      Object.values(validateBilling(input).errors)
    );
    for (const message of messages) assert.doesNotMatch(message, /verific|válid|comprob/i);
  });
});
