"use client";

import type { RefObject } from "react";
import { gsap } from "@/lib/gsap/register";
import { useMotion } from "@/lib/gsap/use-motion";

/** Lo que tarda en abrirse la cota más ancha. Las demás tardan en proporción. */
const LONGEST = 1.1;

export function useLineupMotion(root: RefObject<HTMLElement | null>) {
  useMotion(root, (list) => {
    const marks = gsap.utils.toArray<HTMLElement>("[data-width-mark]", list);
    const widest = Math.max(...marks.map((mark) => mark.offsetWidth));

    for (const mark of marks) {
      gsap.from(mark, {
        "--open": 0,
        duration: (LONGEST * mark.offsetWidth) / widest,
        ease: "power2.inOut",
        clearProps: "--open",
        scrollTrigger: { trigger: mark, start: "top 85%", once: true },
      });
    }
  });
}
