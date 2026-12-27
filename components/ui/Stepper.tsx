import { Minus, Plus } from "lucide-react";
import s from "./stepper.module.css";

interface StepperProps {
  /** Qué se cuenta. */
  label: string;
  value: number;
  max: number;
  /** Nombres de los botones: «Un monitor menos», «Un monitor más». */
  fewer: string;
  more: string;
  onChange: (value: number) => void;
  /** Si el cambio ya se anuncia en otra parte, por ejemplo junto con el total. */
  silent?: boolean;
}

/** Una cantidad, de 1 a `max`. En los topes los botones siguen recibiendo el foco: con `disabled` se perdería. */
export function Stepper({ label, value, max, fewer, more, onChange, silent = false }: StepperProps) {
  return (
    <div role="group" aria-label={label} className={s.stepper}>
      <button
        type="button"
        aria-label={fewer}
        aria-disabled={value <= 1}
        onClick={() => onChange(Math.max(1, value - 1))}
      >
        <Minus aria-hidden="true" />
      </button>
      <output aria-live={silent ? "off" : undefined} className="data">
        {value}
      </output>
      <button
        type="button"
        aria-label={more}
        aria-disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
      >
        <Plus aria-hidden="true" />
      </button>
    </div>
  );
}
