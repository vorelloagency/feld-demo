"use client";

import { useRef, type ComponentProps } from "react";
import { useLineupMotion } from "./lineup.motion";

/** La lista de modelos. Al llegar, cada cota se abre una vez. */
export function ModelList(props: ComponentProps<"ul">) {
  const list = useRef<HTMLUListElement>(null);
  useLineupMotion(list);
  return <ul ref={list} {...props} />;
}
