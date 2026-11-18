import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EsqueletoPagina } from "@/components/app/esqueleto-app";
import { requerirRol } from "@/lib/auth/contexto";
import { crearPlanAccion } from "@/app/(app)/ajustes/planes/acciones";
import { FormularioPlan } from "@/app/(app)/ajustes/planes/formulario-plan";

async function ContenidoNuevoPlan() {
  await requerirRol("/ajustes");

  return (
    <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
      <div className="flex w-full max-w-md flex-col gap-6">
        <Link
          href="/ajustes/planes"
          className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>Planes</span>
        </Link>

        <h1 className="titular text-4xl text-foreground md:text-5xl">Nuevo plan</h1>

        <FormularioPlan accion={crearPlanAccion} />
      </div>
    </main>
  );
}

export default function NuevoPlanPage() {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <ContenidoNuevoPlan />
    </Suspense>
  );
}
