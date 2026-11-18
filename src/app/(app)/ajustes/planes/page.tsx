import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight, ClipboardList } from "lucide-react";
import { EsqueletoPagina } from "@/components/app/esqueleto-app";
import { EstadoVacio } from "@/components/app/estado-vacio";
import { Button } from "@/components/ui/button";
import { requerirRol } from "@/lib/auth/contexto";
import { describirDuracion, listarPlanes, type Plan } from "@/lib/planes/datos";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function formatearPrecioBs(precioBs: number): string {
  const numero = Number.isInteger(precioBs) ? String(precioBs) : precioBs.toFixed(2);
  return `${numero} Bs`;
}

function FilaPlan({ plan, desactivado = false }: { plan: Plan; desactivado?: boolean }) {
  return (
    <li>
      <Link
        href={`/ajustes/planes/${plan.id}`}
        className="flex min-h-14 items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-muted"
      >
        <div className="min-w-0">
          <p className={desactivado ? "font-semibold text-muted-foreground" : "font-semibold text-foreground"}>
            {plan.nombre}
          </p>
          <p className="text-sm text-muted-foreground">{describirDuracion(plan)}</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span
            className={
              desactivado
                ? "titular text-right text-2xl tabular-nums text-muted-foreground"
                : "titular text-right text-2xl tabular-nums text-foreground"
            }
          >
            {formatearPrecioBs(plan.precioBs)}
          </span>
          <ChevronRight
            className="size-5 shrink-0 text-muted-foreground"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </div>
      </Link>
    </li>
  );
}

async function ContenidoPlanes() {
  await requerirRol("/ajustes");
  const supabase = await createSupabaseServerClient();
  const resultado = await listarPlanes(supabase);

  const enlaceAjustes = (
    <Link
      href="/ajustes"
      className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>Ajustes</span>
    </Link>
  );

  if (!resultado.ok) {
    return (
      <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
        <div className="flex w-full max-w-2xl flex-col gap-6">
          {enlaceAjustes}
          <h1 className="titular text-4xl text-foreground md:text-5xl">Planes</h1>
          <p role="alert" className="text-sm font-semibold text-destructive">
            No pudimos cargar los planes. Probá de nuevo.
          </p>
        </div>
      </main>
    );
  }

  const planes = resultado.datos;
  const activos = planes.filter((plan) => plan.activo);
  const desactivados = planes.filter((plan) => !plan.activo);

  if (planes.length === 0) {
    return (
      <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
        <div className="flex w-full max-w-2xl flex-col gap-6">
          {enlaceAjustes}
          <EstadoVacio
            icono={ClipboardList}
            titulo="Planes"
            descripcion="Todavía no hay planes. Creá el primero para poder registrar pagos."
          />
          <Button asChild className="self-start">
            <Link href="/ajustes/planes/nuevo">Nuevo plan</Link>
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
      <div className="flex w-full max-w-2xl flex-col gap-6">
        {enlaceAjustes}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="titular text-4xl text-foreground md:text-5xl">Planes</h1>
          <Button asChild>
            <Link href="/ajustes/planes/nuevo">Nuevo plan</Link>
          </Button>
        </div>

        {activos.length > 0 ? (
          <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
            {activos.map((plan) => (
              <FilaPlan key={plan.id} plan={plan} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No tenés planes activos en este momento.</p>
        )}

        {desactivados.length > 0 && (
          <section className="flex flex-col gap-3 pt-2" aria-labelledby="planes-desactivados-titulo">
            <h2 id="planes-desactivados-titulo" className="text-sm font-semibold text-muted-foreground">
              Planes desactivados
            </h2>
            <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
              {desactivados.map((plan) => (
                <FilaPlan key={plan.id} plan={plan} desactivado />
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}

export default function PlanesPage() {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <ContenidoPlanes />
    </Suspense>
  );
}
