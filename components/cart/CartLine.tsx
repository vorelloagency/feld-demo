import type { CSSProperties } from "react";
import Link from "next/link";
import { Render } from "@/components/media/Render";
import { Stepper } from "@/components/ui/Stepper";
import { purchase } from "@/content";
import { MAX_ITEM_QUANTITY, type CartItem } from "@/lib/domain/cart";
import { getAccessoryById, getModelById } from "@/lib/domain/catalog";
import type { MonitorConfiguration } from "@/lib/domain/configurator";
import { formatUsd } from "@/lib/domain/format";
import { buildConfigurePath, getOptionNames } from "@/lib/domain/share";
import { getFrontShot } from "@/lib/media/product-shots";
import { RENDERS } from "@/lib/media/renders.generated";
import { cart } from "./cart-store";
import s from "./cart.module.css";

const copy = purchase.line;
const textAction = "link inline-flex min-h-11 cursor-pointer items-center";

/** El renglón que se va tenía el foco: pasa al que sigue, al anterior o, si no hay otro, al título. */
function focusNeighbour(button: HTMLElement) {
  const line = button.closest("li");
  const neighbour = line?.nextElementSibling ?? line?.previousElementSibling;
  const target = neighbour?.querySelector("h2") ?? button.closest("dialog")?.querySelector("h1");
  target?.focus();
}

/** Lo que muestra la miniatura. El cable no se ve de frente. */
function getAlt({ modelId, standId, accessoryIds }: MonitorConfiguration) {
  const top = accessoryIds.find((id) => id !== "tb5-cable");
  return copy.alt(getModelById(modelId).name, standId !== "vesa", top && getAccessoryById(top).name);
}

export function CartLine({ item, onLeave }: { item: CartItem; onLeave: () => void }) {
  const { config, quantity } = item;
  const model = getModelById(config.modelId).name;
  const shot = getFrontShot(config);

  return (
    <li className={s.line}>
      <div className={s.thumb} style={{ "--frame": RENDERS[shot].frame.widthMm } as CSSProperties}>
        <Render id={shot} alt={getAlt(config)} sizes="8rem" />
      </div>

      <div>
        <h2 tabIndex={-1} className="font-medium">
          {model}
        </h2>
        <p className="mt-0.5 text-small text-soft">{copy.options(getOptionNames(config))}</p>

        <div className="flex gap-5">
          <Link
            href={buildConfigurePath(config, quantity, item.key)}
            onNavigate={onLeave}
            aria-label={copy.editModel(model)}
            className={textAction}
          >
            {copy.edit}
          </Link>
          <button
            type="button"
            aria-label={copy.removeModel(model)}
            onClick={({ currentTarget, detail }) => {
              if (detail > 1) return; // el segundo clic de un doble clic caería en el renglón que subió
              focusNeighbour(currentTarget);
              cart.remove(item.key);
            }}
            className={textAction}
          >
            {copy.remove}
          </button>
        </div>

        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Stepper
            label={copy.quantity(model)}
            value={quantity}
            max={MAX_ITEM_QUANTITY}
            fewer={copy.fewer(model)}
            more={copy.more(model)}
            onChange={(next) => cart.setQuantity(item.key, next)}
            silent // lo anuncia el diálogo, junto con el total
          />
          <p className="data ml-auto font-medium">{formatUsd(item.unitPriceUsd * quantity)}</p>
        </div>
        {quantity === MAX_ITEM_QUANTITY && (
          <p className="mt-2 text-small text-soft">{copy.limit(MAX_ITEM_QUANTITY)}</p>
        )}
      </div>
    </li>
  );
}
