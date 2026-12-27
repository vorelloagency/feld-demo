import { purchase } from "../../content/dominio.ts";
import { getEmailError } from "./cart.ts";

/** Datos para la factura de una empresa. No viajan en ningún enlace. */
export interface BillingInput {
  legalName: string;
  /** Identificación fiscal de cualquier país: CUIT, RUT, NIT, RFC, VAT… */
  taxId: string;
  country: string;
  contactEmail: string;
}

export type BillingErrors = Partial<Record<keyof BillingInput, string>>;

export const EMPTY_BILLING: BillingInput = {
  legalName: "",
  taxId: "",
  country: "",
  contactEmail: "",
};

const copy = purchase.errors;

/** Lo que entra en la primera hoja de la proforma. Más largo suele ser un texto pegado por error. */
const MAX_LENGTH = 200;

/** Mira solo la forma: no se consulta a ningún organismo. La Ñ y el & están por el RFC de México. */
function getTaxIdError(taxId: string): string | null {
  const value = taxId.trim();
  if (value === "") return copy.taxId.missing;
  const digits = value.replace(/\D/g, "").length;
  return /^[A-Za-zÑñ&0-9./ -]{6,20}$/.test(value) && digits >= 5 ? null : copy.taxId.invalid;
}

export function validateBilling(input: BillingInput): { valid: boolean; errors: BillingErrors } {
  const errors: BillingErrors = {};

  if (input.legalName.trim().length < 2) errors.legalName = copy.legalName;

  const taxIdError = getTaxIdError(input.taxId);
  if (taxIdError) errors.taxId = taxIdError;

  if (input.country.trim().length < 2) errors.country = copy.country;

  const emailError = getEmailError(input.contactEmail);
  if (emailError) errors.contactEmail = emailError;

  for (const field of ["legalName", "country", "contactEmail"] as const) {
    if (input[field].trim().length > MAX_LENGTH) errors[field] = copy.tooLong(MAX_LENGTH);
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
