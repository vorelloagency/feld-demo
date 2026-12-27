import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { compare } from "@/content";
import { Comparison } from "./_components/Comparison";
import { SpecTable } from "./_components/SpecTable";

export const metadata: Metadata = {
  title: compare.meta.title,
  description: compare.meta.description,
  alternates: { canonical: "/comparar" },
};

export default async function ComparePage() {
  // El monitor elegido está en la URL: la página se arma con cada pedido, así ya llega con ese.
  await connection();

  return (
    <>
      <div className="page pt-22 pb-[clamp(4.5rem,9vw,8rem)]">
        <h1 className="title text-title-1">{compare.title}</h1>
        <Comparison />
      </div>

      <div className="bg-white">
        <div className="page py-[clamp(4.5rem,9vw,8rem)]">
          <SpecTable />
          <p className="mt-[clamp(3.5rem,6vw,5rem)] max-w-[38rem] text-lead">{compare.closing.body}</p>
          <p className="mt-2 flex flex-wrap gap-x-8">
            <Link href="/configurar#computadora" className="link py-2.5">
              {compare.closing.computer}
            </Link>
            <Link href="/configurar?vista=mesa#mesa" className="link py-2.5">
              {compare.closing.desk}
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}
