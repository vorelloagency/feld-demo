import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/Button";
import { global } from "@/content";

const copy = global.notFound;

export const metadata: Metadata = { title: copy.title };

export default function NotFound() {
  return (
    <section className="page grid min-h-svh content-center justify-items-start gap-6 pt-24 pb-16">
      <h1 className="title text-title-1">{copy.title}</h1>
      <p className="max-w-[34rem] text-lead">{copy.body}</p>
      <ButtonLink href="/">{copy.action}</ButtonLink>
    </section>
  );
}
