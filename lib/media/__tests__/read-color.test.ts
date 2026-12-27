import assert from "node:assert/strict";
import { test } from "node:test";
import { parseRgb, settleColor, toHex } from "../read-color.ts";

test("escribe el color en seis cifras y en mayúsculas", () => {
  assert.equal(toHex([119, 119, 119]), "#777777");
  assert.equal(toHex([0, 10, 255]), "#000AFF");
});

test("lee el color que devuelve el navegador", () => {
  assert.deepEqual(parseRgb("rgb(119, 119, 119)"), [119, 119, 119]);
  assert.deepEqual(parseRgb("rgba(1, 2, 3, 0.5)"), [1, 2, 3]);
});

test("descarta el ruido que agrega el navegador sobre una muestra", () => {
  assert.deepEqual(settleColor([118, 120, 119], [119, 119, 119]), [119, 119, 119]);
});

test("no corrige una diferencia real ni un punto fuera de las muestras", () => {
  assert.deepEqual(settleColor([0, 0, 0], [119, 119, 119]), [0, 0, 0]);
  assert.deepEqual(settleColor([118, 120, 119]), [118, 120, 119]);
});
