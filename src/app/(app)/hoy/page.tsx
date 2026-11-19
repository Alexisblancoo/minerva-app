import { Suspense } from "react";
import { EsqueletoPagina } from "@/components/app/esqueleto-app";
import { requerirRol } from "@/lib/auth/contexto";
import { BuscadorPuerta } from "@/app/(app)/hoy/buscador-puerta";

async function ContenidoHoy() {
  await requerirRol("/hoy");

  return (
    <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
      <div className="flex w-full max-w-2xl flex-col gap-6">
        <h1 className="titular text-4xl text-foreground md:text-5xl">Hoy</h1>
        <BuscadorPuerta />
      </div>
    </main>
  );
}

export default function HoyPage() {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <ContenidoHoy />
    </Suspense>
  );
}
