import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/Button";
import { proforma as copy } from "@/content";
import { parseLinesFromSearchParams } from "@/lib/domain/share";
import { ProformaView } from "./_components/ProformaView";

export const metadata: Metadata = {
  title: copy.title,
  description: copy.description,
  robots: { index: false },
};

export default async function ProformaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const lines = parseLinesFromSearchParams(params);

  if (lines.length === 0) {
    return (
      <section className="page grid min-h-svh content-center justify-items-start gap-6 pt-24 pb-16">
        <h1 className="title text-title-1">{copy.empty.title}</h1>
        <p className="max-w-[34rem] text-lead">{copy.empty.body}</p>
        <ButtonLink href="/configurar">{copy.empty.action}</ButtonLink>
      </section>
    );
  }

  return (
    <ProformaView
      key={JSON.stringify(params)}
      lines={lines}
      initialDelivery={params.entrega === "pickup" ? "pickup" : "shipping"}
      // La fecha se fija acá: el HTML y el navegador escriben la misma.
      issuedAt={new Date()}
    />
  );
}
