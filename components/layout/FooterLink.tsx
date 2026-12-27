"use client";

import type { ComponentProps, MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ButtonLink } from "@/components/ui/Button";

interface FooterLinkProps extends Omit<ComponentProps<typeof Link>, "href" | "onClick"> {
  href: string;
  look?: "link" | "button";
}

/**
 * Un enlace del pie a la página en la que ya estás conserva lo elegido: la dirección guarda
 * el monitor armado. Solo un enlace a otro modelo lo reemplaza.
 */
export function FooterLink({ href, look = "link", ...props }: FooterLinkProps) {
  const router = useRouter();

  function stayOnPage(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = new URL(href, window.location.href);
    if (target.pathname !== window.location.pathname) return;
    event.preventDefault();

    if (!target.searchParams.has("model")) {
      const search = new URLSearchParams(window.location.search);
      target.searchParams.forEach((value, key) => search.set(key, value));
      target.search = search.toString();
    }
    const isHere = target.search === window.location.search;
    if (isHere && !target.hash) window.scrollTo({ top: 0 });
    else router.push(target.pathname + target.search + target.hash);
  }

  const Component = look === "button" ? ButtonLink : Link;
  return <Component href={href} onClick={stayOnPage} {...props} />;
}
