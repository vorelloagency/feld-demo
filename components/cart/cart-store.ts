"use client";

import { useSyncExternalStore } from "react";
import {
  addItemToCart,
  removeItemFromCart,
  replaceItemInCart,
  restoreCart,
  updateItemQuantity,
  type CartItem,
} from "@/lib/domain/cart";
import type { MonitorConfiguration } from "@/lib/domain/configurator";

const STORAGE_KEY = "feld:carrito";
const EMPTY: readonly CartItem[] = [];

let items: readonly CartItem[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function read(): readonly CartItem[] {
  try {
    return restoreCart(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]"));
  } catch {
    return EMPTY; // almacenamiento bloqueado o contenido ilegible
  }
}

function publish(next: readonly CartItem[]) {
  items = next;
  listeners.forEach((listener) => listener());
}

function save(next: readonly CartItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Sin almacenamiento el carrito dura lo que dure la página.
  }
  publish(next);
}

function onStorage(event: StorageEvent) {
  if (event.key === STORAGE_KEY || event.key === null) publish(read());
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function getItems() {
  if (!loaded) {
    loaded = true;
    items = read();
  }
  return items;
}

export const useCartItems = () => useSyncExternalStore(subscribe, getItems, () => EMPTY);

export const cart = {
  add: (config: MonitorConfiguration, quantity = 1) => save(addItemToCart(getItems(), config, quantity)),
  replace: (key: string, config: MonitorConfiguration, quantity: number) =>
    save(replaceItemInCart(getItems(), key, config, quantity)),
  setQuantity: (key: string, quantity: number) => save(updateItemQuantity(getItems(), key, quantity)),
  remove: (key: string) => save(removeItemFromCart(getItems(), key)),
  clear: () => save(EMPTY),
};

export const CART_DIALOG_ID = "carrito";

export function openCart() {
  const dialog = document.getElementById(CART_DIALOG_ID);
  if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal();
}
