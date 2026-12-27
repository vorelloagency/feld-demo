import type { ComponentProps } from "react";
import Link from "next/link";

const base =
  "inline-flex min-h-12 cursor-pointer items-center justify-center rounded-control px-6 text-center font-medium transition-colors duration-150 disabled:cursor-not-allowed";

const variants = {
  primary: `${base} bg-black text-white hover:bg-[#333] disabled:bg-[#8a8a8a]`,
  secondary: `${base} border border-black bg-transparent text-black hover:bg-black hover:text-white`,
} as const;

type Variant = keyof typeof variants;

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button type={type} className={`${variants[variant]} ${className}`} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={`${variants[variant]} ${className}`} {...props} />;
}
