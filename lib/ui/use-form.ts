"use client";

import { useRef, useState, type ChangeEvent, type SubmitEvent } from "react";

type Values = Record<string, string>;
type Errors<T> = Partial<Record<keyof T, string>>;
type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/**
 * Estado y validación de un formulario corto.
 *
 * Los errores aparecen al salir de un campo ya editado o al enviar, y se borran
 * apenas se resuelven. Al enviar con errores, el foco va al primero.
 */
export function useForm<T extends Values>(initial: T, validate: (values: T) => Errors<T>) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Errors<T>>({});
  const [announcement, setAnnouncement] = useState("");
  const edited = useRef(new Set<string>());

  function setValue(name: keyof T & string, value: string) {
    const next = { ...values, [name]: value };
    setValues(next);
    if (errors[name] && !validate(next)[name]) {
      setErrors({ ...errors, [name]: undefined });
      setAnnouncement("");
    }
  }

  const field = (name: keyof T & string) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event: ChangeEvent<Control>) => {
      edited.current.add(name);
      setValue(name, event.target.value);
    },
    onBlur: () => {
      if (!edited.current.has(name)) return;
      const error = validate(values)[name];
      setErrors({ ...errors, [name]: error });
      setAnnouncement(error ?? "");
    },
  });

  const submit = (onValid: (values: T) => void) => (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    const firstInvalid = Array.from(event.currentTarget.elements).find(
      (element) => "name" in element && found[element.name as keyof T]
    );
    if (firstInvalid instanceof HTMLElement) firstInvalid.focus();
    else onValid(values);
  };

  return { values, setValue, field, submit, announcement };
}
