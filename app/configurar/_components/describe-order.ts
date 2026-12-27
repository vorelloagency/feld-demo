import { configure } from "@/content";
import { getModelById } from "@/lib/domain/catalog";
import { formatUsd } from "@/lib/domain/format";
import { getOptionNames, type QuoteLine } from "@/lib/domain/share";

/** El pedido en una frase, con lo que cuesta. */
export const describeOrder = ({ config, quantity }: QuoteLine, totalUsd: number): string =>
  configure.approval.order(
    quantity,
    getModelById(config.modelId).name,
    getOptionNames(config),
    formatUsd(totalUsd)
  );
