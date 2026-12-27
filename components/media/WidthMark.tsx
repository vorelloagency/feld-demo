import { global } from "@/content";
import { formatCm } from "@/lib/domain/format";
import s from "./width-mark.module.css";

/**
 * La cota con el ancho del monitor, debajo de su render. Quien la usa define
 * `--inset`: lo que la toma deja libre a cada lado.
 */
export function WidthMark({ widthCm }: { widthCm: number }) {
  return (
    <p data-width-mark className={`data ${s.mark}`}>
      <span>
        {formatCm(widthCm)}
        <span className="sr-only"> {global.widthSuffix}</span>
      </span>
    </p>
  );
}
