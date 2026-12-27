"use client";

import type { RefObject } from "react";
import { gsap, useGSAP } from "./register";

/**
 * Corre una animación solo si la persona admite movimiento. Sin movimiento o
 * sin JavaScript manda la versión estática, que es CSS puro.
 */
export function useMotion<T extends HTMLElement>(
  scope: RefObject<T | null>,
  setup: (root: T) => void | (() => void)
) {
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        if (scope.current) return setup(scope.current);
      });
      return () => media.revert();
    },
    { scope }
  );
}
