import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatAmount, formatCm, formatNumber, formatSize, formatUsd } from "../format.ts";

describe("format", () => {
  it("writes numbers in Spanish, with a thousands point even at four digits", () => {
    assert.equal(formatNumber(2304), "2.304");
    assert.equal(formatNumber(14745600), "14.745.600");
    assert.equal(formatNumber(218), "218");
    assert.equal(formatNumber(0.51), "0,51");
    assert.equal(formatNumber(0), "0");
  });

  it("treats decimals as a maximum and never pads with zeros", () => {
    assert.equal(formatNumber(0.514, 2), "0,51");
    assert.equal(formatNumber(0.5, 2), "0,5");
    assert.equal(formatNumber(1.96, 1), "2");
    assert.equal(formatNumber(1234.56, 0), "1.235");
  });

  it("keeps the number and its unit on the same line", () => {
    assert.equal(formatUsd(3890), "USD\u00a03.890");
    assert.equal(formatUsd(45), "USD\u00a045");
    assert.equal(formatUsd(0), "USD\u00a00");
    assert.equal(formatUsd(12345678), "USD\u00a012.345.678");
    assert.equal(formatCm(71.3), "71,3\u00a0cm");
    assert.equal(formatCm(120), "120\u00a0cm");
    assert.equal(formatCm(61.27), "61,3\u00a0cm");
  });

  it("puts the minus sign before the currency", () => {
    assert.equal(formatAmount(-732), `−${formatUsd(732)}`);
    assert.equal(formatAmount(732), formatUsd(732));
    assert.equal(formatAmount(0), formatUsd(0));
  });

  it("writes sizes with one unit at the end, breaking only after a multiplication sign", () => {
    assert.equal(formatSize(71.3, 40.8), "71,3\u00a0× 40,8\u00a0cm");
    assert.equal(formatSize(120, 75), "120\u00a0× 75\u00a0cm");
    assert.equal(formatSize(71.3, 40.8, 3.1), "71,3\u00a0× 40,8\u00a0× 3,1\u00a0cm");
  });
});
