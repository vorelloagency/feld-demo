import type { ComponentProps, ReactNode } from "react";

interface ChoiceProps extends Omit<ComponentProps<"input">, "type" | "title" | "size"> {
  type?: "radio" | "checkbox";
  title: ReactNode;
  /** Alineado a la derecha: precio o diferencia. */
  aside?: ReactNode;
}

/**
 * Una opción por renglón. Toda la fila responde al clic; el control es nativo,
 * así que teclado y lectores de pantalla funcionan sin agregar nada.
 */
export function Choice({ type = "radio", title, aside, children, className = "", ...input }: ChoiceProps) {
  return (
    <label
      className={`flex cursor-pointer gap-3.5 rounded-control border border-field px-4 py-3.5 transition-[background-color,box-shadow] duration-150 has-checked:border-black has-checked:bg-white has-checked:shadow-[inset_0_0_0_1px_#000] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-black has-disabled:cursor-not-allowed has-disabled:border-line ${className}`}
    >
      <input
        type={type}
        className="mt-[0.2rem] size-4.5 shrink-0 cursor-[inherit] accent-black outline-none focus-visible:shadow-none"
        {...input}
      />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-4">
          <span className="font-medium">{title}</span>
          {aside && <span className="data">{aside}</span>}
        </span>
        {children && <span className="mt-0.5 block text-small text-soft">{children}</span>}
      </span>
    </label>
  );
}

interface SegmentsProps<T extends string> {
  legend: string;
  hideLegend?: boolean;
  name: string;
  value: T;
  options: readonly { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
  className?: string;
}

/** Pocas opciones cortas, una al lado de la otra. Sobre una imagen, definí `--segment-bg`. */
export function Segments<T extends string>({
  legend,
  hideLegend = false,
  name,
  value,
  options,
  onChange,
  className = "",
}: SegmentsProps<T>) {
  return (
    <fieldset className={`min-w-0 ${className}`}>
      <legend className={hideLegend ? "sr-only" : "mb-2 font-medium"}>{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="data flex min-h-11 cursor-pointer items-center rounded-control border border-black bg-(--segment-bg,transparent) px-4 font-[450] transition-colors duration-150 not-has-checked:hover:bg-black/15 has-checked:bg-black has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-black"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
