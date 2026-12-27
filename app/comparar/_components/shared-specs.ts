import { compare } from "@/content";
import { ACCESSORIES, GLASS_OPTIONS, MODELS } from "@/lib/domain/catalog";
import type { SpecGroup, SpecRow } from "@/lib/domain/compare";
import { getConditionById } from "@/lib/domain/conditions";
import { formatNumber, formatUsd } from "@/lib/domain/format";
import { BEZEL_MM } from "@/lib/domain/product-geometry";

const copy = compare.table.shared;

function sharedRow(id: string, label: string, value: readonly string[]): SpecRow {
  return {
    id,
    label,
    values: { "feld-27": value, "feld-32-ref": value, "feld-38-wide": value },
    differs: false,
  };
}

const withPrice = (name: string, priceUsd: number) =>
  priceUsd > 0 ? copy.extra(name, formatUsd(priceUsd)) : name;

const glass = GLASS_OPTIONS.map(({ shortLabel, priceUsd }) => withPrice(shortLabel, priceUsd));
const box = MODELS[0].inTheBox.filter((item) => MODELS.every(({ inTheBox }) => inTheBox.includes(item)));
const accessories = ACCESSORIES.filter(({ id }) =>
  MODELS.every(({ compatibleAccessories }) => compatibleAccessories.includes(id))
).map(({ name, priceUsd }) => withPrice(name, priceUsd));

/**
 * Lo que no cambia entre los tres. `getSpecTable()` solo trae filas que difieren;
 * estas salen del mismo dominio y tienen la misma forma.
 */
export const SHARED_SPECS: SpecGroup = {
  id: "shared",
  label: copy.group,
  rows: [
    sharedRow("bezel", copy.bezel, [copy.bezelValue(`${formatNumber(BEZEL_MM)}\u00a0mm`)]),
    sharedRow("glass", copy.glass, glass),
    sharedRow("box", copy.box, box),
    sharedRow("accessories", copy.accessories, accessories),
    sharedRow("warranty", copy.warranty, [getConditionById("garantia").summary]),
  ],
};
