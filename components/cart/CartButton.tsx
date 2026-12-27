"use client";

import { global } from "@/content";
import { openCart, useCartItems } from "./cart-store";

export function CartButton({ className = "" }: { className?: string }) {
  const count = useCartItems().reduce((sum, item) => sum + item.quantity, 0);

  return (
    <button type="button" onClick={openCart} aria-haspopup="dialog" className={`cursor-pointer ${className}`}>
      {global.nav.cart}
      {count > 0 && <span className="data"> ({count})</span>}
    </button>
  );
}
