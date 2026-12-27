"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CartButton } from "@/components/cart/CartButton";
import { global } from "@/content";
import { watchScrollDirection } from "./header-state";
import { Logo } from "./Logo";
import s from "./header.module.css";

const LINKS = [
  { href: "/comparar", label: global.nav.compare },
  { href: "/configurar", label: global.nav.configure },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const floating = pathname === "/";

  useEffect(() => {
    if (floating) return watchScrollDirection();
  }, [floating]);

  return (
    // Con nombre propio, el monitor que viaja de una página a otra le pasa por debajo.
    <header className={`${s.header} ${floating ? s.floating : ""} [view-transition-name:menu] print:hidden`}>
      <nav aria-label={global.nav.label} className={`page ${s.bar}`}>
        {/* Sin precarga: la portada trae su propia hoja de estilos y desde acá casi nadie vuelve. */}
        <Link href="/" prefetch={false} aria-label={global.nav.home} className="py-3 pr-1">
          <Logo className="h-[1.375rem] w-auto" />
        </Link>
        {LINKS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className="py-3 font-[450] underline-offset-[0.35em] hover:underline aria-[current=page]:underline"
          >
            {label}
          </Link>
        ))}
        <CartButton className="py-3 font-[450] underline-offset-[0.35em] hover:underline" />
      </nav>
    </header>
  );
}
