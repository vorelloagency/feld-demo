"use client";

import { useSyncExternalStore } from "react";
import { EMPTY_BILLING, type BillingInput } from "@/lib/domain/billing";

/**
 * Datos de facturación: los deja el pedido y los toma la proforma. Duran lo que
 * la pestaña, y nunca van a la URL ni a `localStorage`.
 */
const STORAGE_KEY = "feld:facturacion";

let current: BillingInput = EMPTY_BILLING;
let loaded = false;
const listeners = new Set<() => void>();

function read(): BillingInput {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "{}");
    const text = (name: keyof BillingInput) => (typeof saved[name] === "string" ? saved[name] : "");
    return {
      legalName: text("legalName"),
      taxId: text("taxId"),
      country: text("country"),
      contactEmail: text("contactEmail"),
    };
  } catch {
    return EMPTY_BILLING; // almacenamiento bloqueado o contenido ilegible
  }
}

function save(next: BillingInput) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Sin almacenamiento los datos duran lo que dure la página.
  }
  loaded = true;
  current = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getBilling() {
  if (!loaded) {
    loaded = true;
    current = read();
  }
  return current;
}

export const useBilling = () => useSyncExternalStore(subscribe, getBilling, () => EMPTY_BILLING);

export const billing = { save };
