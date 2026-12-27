"use client";

import { cart, openCart, useCartItems } from "@/components/cart/cart-store";
import { Button } from "@/components/ui/Button";
import { configure } from "@/content";
import { addItemToCart, calculateCartSummary } from "@/lib/domain/cart";
import { getModelById } from "@/lib/domain/catalog";
import { computeDeskScene } from "@/lib/domain/desk";
import { formatUsd } from "@/lib/domain/format";
import { ApprovalNotice } from "./ApprovalNotice";
import { ComputerCheck } from "./checks/ComputerCheck";
import { DeskCheck } from "./checks/DeskCheck";
import { getDeskInput } from "./checks/desk-settings";
import { AccessoryOptions, GlassOptions, Messages, ModelOptions, StandOptions } from "./Options";
import { Stage } from "./Stage";
import { Summary } from "./Summary";
import { useConfigurator, type Notice } from "./use-configurator";
import { useVisit } from "./use-visit";
import s from "./configurator.module.css";

/** Un enlace a otra configuración arranca de nuevo, aunque ya estés acá. */
export function Configurator() {
  const { visit, writeAddress } = useVisit();
  return <Visit key={visit} writeAddress={writeAddress} />;
}

function Visit({ writeAddress }: { writeAddress: (path: string) => () => void }) {
  const state = useConfigurator(writeAddress);
  const { config, quantity, desk, notice, original } = state;
  /** Si el renglón ya no está en el carrito, se agrega como cualquier otro. */
  const editing = useCartItems().find(({ key }) => key === state.editing);
  const model = getModelById(config.modelId);
  const scene = computeDeskScene(getDeskInput(config, desk));
  const totals = calculateCartSummary(addItemToCart([], config, quantity));
  const totalUsd = totals.subtotalUsd - totals.studioDiscountUsd;
  const messagesAt = (at: Notice["at"]) => (notice?.at === at ? notice.messages : undefined);

  function saveToCart() {
    if (editing) cart.replace(editing.key, config, quantity);
    else cart.add(config, quantity);
    state.finishEditing();
    openCart();
  }

  return (
    <div className={s.layout}>
      <Stage config={config} view={state.view} desk={desk} scene={scene} onViewChange={state.showView} />

      <div className={s.panel}>
        <div className={s.content}>
          <div>
            <h1 className="title text-title-2">{model.name}</h1>
            <p className="mt-2 text-lead">{model.tagline}</p>
            <Messages items={messagesAt("link")} />
          </div>
          {original && (
            <ApprovalNotice
              original={original}
              isChanged={!state.isOriginal}
              onRestore={state.restoreOriginal}
            />
          )}

          <ModelOptions selected={config.modelId} onChoose={state.chooseModel} messages={messagesAt("model")} />
          <ComputerCheck modelId={config.modelId} />
          <GlassOptions selected={config.glassId} onChoose={state.chooseGlass} />
          <StandOptions modelId={config.modelId} selected={config.standId} onChoose={state.chooseStand} />
          <DeskCheck
            config={config}
            settings={desk}
            scene={scene}
            onChange={state.changeDesk}
            onChooseStand={state.chooseStand}
          />
          <AccessoryOptions
            modelId={config.modelId}
            selected={config.accessoryIds}
            onChoose={state.toggleAccessory}
            messages={messagesAt("accessories")}
          />
          <Summary
            order={{ config, quantity }}
            totals={totals}
            totalUsd={totalUsd}
            onQuantityChange={state.changeQuantity}
          />
        </div>

        <div className={s.bar}>
          <p>
            <span className="data title block text-title-3 lg:text-title-2">{formatUsd(totalUsd)}</span>
            <span className="text-small text-soft">{configure.summary.note(quantity)}</span>
          </p>
          <Button onClick={saveToCart} className="whitespace-nowrap">
            {editing ? configure.summary.save : configure.summary.add}
          </Button>
        </div>
      </div>
    </div>
  );
}
