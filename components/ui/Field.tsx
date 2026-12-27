import { useId, type ComponentProps, type ReactNode } from "react";
import { ChevronDown, CircleAlert } from "lucide-react";
import { global } from "@/content";

interface Shell {
  label: string;
  /** Aclaración permanente, entre el rótulo y el control. */
  hint?: ReactNode;
  error?: string;
}

const control =
  "block min-h-12 w-full rounded-control border border-field bg-white px-3.5 text-body aria-invalid:border-black aria-invalid:shadow-[inset_0_0_0_1px_#000]";

function useFieldIds({ hint, error }: Shell) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return { id, describedBy, invalid: error ? true : undefined };
}

function FieldShell({ id, label, hint, error, children }: Shell & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-0.5 text-small text-soft">
          {hint}
        </p>
      )}
      <div className="relative mt-2">{children}</div>
      {error && (
        <p id={`${id}-error`} className="mt-2 flex gap-2 text-small font-medium">
          <CircleAlert aria-hidden="true" className="mt-px size-5 shrink-0" />
          <span>
            <span className="sr-only">{global.errorPrefix}</span>
            {error}
          </span>
        </p>
      )}
    </div>
  );
}

export function Field({ label, hint, error, className = "", ...input }: Shell & ComponentProps<"input">) {
  const { id, describedBy, invalid } = useFieldIds({ label, hint, error });
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <input id={id} aria-describedby={describedBy} aria-invalid={invalid} className={`${control} ${className}`} {...input} />
    </FieldShell>
  );
}

export function SelectField({ label, hint, error, className = "", ...select }: Shell & ComponentProps<"select">) {
  const { id, describedBy, invalid } = useFieldIds({ label, hint, error });
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <select
        id={id}
        aria-describedby={describedBy}
        aria-invalid={invalid}
        className={`${control} appearance-none pr-12 text-ellipsis ${className}`}
        {...select}
      />
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2"
      />
    </FieldShell>
  );
}
