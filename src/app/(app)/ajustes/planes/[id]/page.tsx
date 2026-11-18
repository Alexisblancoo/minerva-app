import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { EsqueletoPagina } from "@/components/app/esqueleto-app";
import { Button } from "@/components/ui/button";
import { requerirRol } from "@/lib/auth/contexto";
import { listarPlanes } from "@/lib/planes/datos";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  cambiarEstadoPlanAccion,
  editarPlanAccion,
} from "@/app/(app)/ajustes/planes/acciones";
import { FormularioPlan } from "@/app/(app)/ajustes/planes/formulario-plan";

async function ContenidoEditarPlan({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requerirRol("/ajustes");
  const { id } = await params;

  const supabase = await createSupabaseServerClient();
  const resultado = await listarPlanes(supabase);

  const enlacePlanes = (
    <Link
      href="/ajustes/planes"
      className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>Planes</span>
    </Link>
  );

  if (!resultado.ok) {
    return (
      <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
        <div className="flex w-full max-w-md flex-col gap-6">
          {enlacePlanes}
          <p role="alert" className="text-sm font-semibold text-destructive">
            No pudimos cargar el plan. Probá de nuevo.
          </p>
        </div>
      </main>
    );
  }

  const plan = resultado.datos.find((item) => item.id === id);
  if (!plan) notFound();

  const editarConId = editarPlanAccion.bind(null, plan.id);
  const cambiarEstadoConId = cambiarEstadoPlanAccion.bind(null, plan.id, !plan.activo);

  return (
    <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
      <div className="flex w-full max-w-md flex-col gap-6">
        {enlacePlanes}

        <h1 className="titular break-words text-4xl text-foreground md:text-5xl">
          {plan.nombre}
        </h1>

        <FormularioPlan plan={plan} accion={editarConId} />

        <div className="border-t border-border pt-6">
          <form action={cambiarEstadoConId} className="flex flex-col gap-3">
            <Button type="submit" variant="outline" className="w-full sm:w-auto sm:self-start">
              {plan.activo ? "Desactivar plan" : "Volver a activar"}
            </Button>
            {plan.activo && (
              <p className="text-sm text-muted-foreground">
                Los socios que ya pagaron este plan no se ven afectados.
              </p>
            )}
          </form>
        </div>
      </div>
    </main>
  );
}

export default function EditarPlanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <ContenidoEditarPlan params={params} />
    </Suspense>
  );
}
