import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { AccessoryId, GlassId, ModelId, StandId } from "@/lib/domain/catalog";
import {
  buildConfigKey,
  parseConfigFromSearchParams,
  resolveConfiguration,
  toggleAccessory,
  type ConfigurationConflict,
} from "@/lib/domain/configurator";
import { buildApprovalPath, buildConfigurePath, readApprovalParams, type QuoteLine } from "@/lib/domain/share";
import { DEFAULT_DESK, type DeskSettings } from "./checks/desk-settings";
import type { StageView } from "./stage-views";

/** Lo que se ajustó solo, contado donde pasó: arriba si venía en el enlace; si no, debajo de su grupo. */
export interface Notice {
  at: "link" | "model" | "accessories";
  messages: readonly string[];
}

interface State extends QuoteLine {
  view: StageView;
  desk: DeskSettings;
  notice: Notice | null;
  /** La clave del renglón del carrito que se está cambiando. */
  editing: string | null;
}

/** Lo último que se configuró en esta pestaña. Vuelve si el enlace no trae una configuración. */
let latest: QuoteLine | null = null;

const createNotice = (at: Notice["at"], conflicts: readonly ConfigurationConflict[]): Notice | null =>
  conflicts.length > 0 ? { at, messages: conflicts.map(({ message }) => message) } : null;

function readUrl(params: URLSearchParams) {
  const { config, conflicts } = parseConfigFromSearchParams(params);
  const { forApproval, quantity } = readApprovalParams(params);
  const order: QuoteLine = latest && !params.has("model") ? latest : { config, quantity };
  const state: State = {
    ...order,
    view: params.get("vista") === "mesa" ? "mesa" : "frente",
    desk: DEFAULT_DESK,
    notice: createNotice("link", conflicts),
    editing: params.get("editar"),
  };
  return { state, original: forApproval ? order : null };
}

const isSameOrder = (a: QuoteLine, b: QuoteLine) =>
  a.quantity === b.quantity && buildConfigKey(a.config) === buildConfigKey(b.config);

export function useConfigurator(writeAddress: (path: string) => () => void) {
  // Se lee acá y no en el servidor: al volver con «atrás», Next repone la página
  // como llegó la primera vez, pero con la última dirección.
  const params = useSearchParams();
  const [{ state: initial, original }] = useState(() => readUrl(params));
  const [state, setState] = useState(initial);
  const { config, quantity, view, editing } = state;

  const isOriginal = original !== null && isSameOrder(original, state);
  const path = isOriginal
    ? buildApprovalPath(config, quantity)
    : buildConfigurePath(config, quantity, editing);

  useEffect(() => {
    latest = { config, quantity };
  }, [config, quantity]);
  useEffect(() => writeAddress(path), [path, writeAddress]);

  /** Cada cambio borra el aviso anterior. */
  const change = (next: Partial<State>) => setState((previous) => ({ ...previous, notice: null, ...next }));
  /** La mesa ya muestra el monitor de frente: si está a la vista, se queda. */
  const front = view === "mesa" ? view : "frente";

  return {
    ...state,
    /** El pedido que hay que aprobar, si se llegó por ese enlace. */
    original,
    isOriginal,

    showView: (next: StageView) => setState((previous) => ({ ...previous, view: next })),

    chooseModel(modelId: ModelId) {
      const { config: next, conflicts } = resolveConfiguration({ ...config, modelId });
      change({ config: next, view: front, notice: createNotice("model", conflicts) });
    },
    chooseGlass: (glassId: GlassId) => change({ config: { ...config, glassId }, view: "vidrio" }),
    chooseStand: (standId: StandId) => change({ config: { ...config, standId }, view: "dorso" }),
    toggleAccessory(id: AccessoryId) {
      const { config: next, conflicts } = toggleAccessory(config, id);
      change({
        config: next,
        view: id === "tb5-cable" ? "dorso" : front,
        notice: createNotice("accessories", conflicts),
      });
    },
    changeDesk: (desk: DeskSettings) => change({ desk, view: "mesa" }),
    changeQuantity: (next: number) => change({ quantity: next }),
    restoreOriginal: () => original && change(original),
    finishEditing: () => setState((previous) => ({ ...previous, editing: null })),
  };
}
