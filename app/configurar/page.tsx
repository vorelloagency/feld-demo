import type { Metadata } from "next";
import { connection } from "next/server";
import { configure } from "@/content";
import { Conditions } from "./_components/checks/Conditions";
import { Configurator } from "./_components/Configurator";

export const metadata: Metadata = {
  title: configure.title,
  description: configure.description,
  alternates: { canonical: "/configurar" },
};

export default async function ConfigurePage() {
  // La configuración está en la URL: la página se arma con cada pedido, así ya llega con esa.
  await connection();

  return (
    <>
      <Configurator />
      <Conditions />
    </>
  );
}
