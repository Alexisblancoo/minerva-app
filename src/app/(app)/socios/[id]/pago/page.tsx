import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { EsqueletoPagina } from "@/components/app/esqueleto-app";
import { requerirRol } from "@/lib/auth/contexto";
import { listarPlanes } from "@/lib/planes/datos";
import { obtenerSocio } from "@/lib/socios/datos";
import { describirEstado, type TonoEstado } from "@/lib/socios/estado";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hoyEnLaPaz } from "@/lib/vigencia";
import { registrarPagoAccion } from "@/app/(app)/pagos/acciones";
import { FormularioPago } from "@/app/(app)/socios/[id]/pago/formulario-pago";

const CLASE_TONO: Record<TonoEstado, string> = {
  ok: "text-estado-ok",
  aviso: "text-estado-aviso",
  vencido: "text-destructive",
  neutro: "text-muted-foreground",
};

async function ContenidoRegistrarPago({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requerirRol("/socios");
  const { id } = await params;

  const hoy = hoyEnLaPaz(new Date());
  const supabase = await createSupabaseServerClient();
  const [resultadoSocio, resultadoPlanes] = await Promise.all([
    obtenerSocio(supabase, id),
    listarPlanes(supabase, { soloActivos: true }),
  ]);

  const enlaceVolver = (
    <Link
      href={`/socios/${id}`}
      className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>Volver a la ficha</span>
    </Link>
  );

  if (!resultadoSocio.ok) {
    if (resultadoSocio.error === "no_encontrado") notFound();
    return (
      <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
        <div className="flex w-full max-w-md flex-col gap-6">
          {enlaceVolver}
          <p role="alert" className="text-sm font-semibold text-destructive">
            No pudimos cargar el socio. Probá de nuevo.
          </p>
        </div>
      </main>
    );
  }

  if (!resultadoPlanes.ok) {
    return (
      <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
        <div className="flex w-full max-w-md flex-col gap-6">
          {enlaceVolver}
          <p role="alert" className="text-sm font-semibold text-destructive">
            No pudimos cargar los planes. Probá de nuevo.
          </p>
        </div>
      </main>
    );
  }

  const socio = resultadoSocio.datos;
  const planes = resultadoPlanes.datos;
  const { etiqueta, detalle, tono } = describirEstado(hoy, socio.fechaVencimiento);
  const registrarConSocio = registrarPagoAccion.bind(null, socio.id);

  return (
    <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
      <div className="flex w-full max-w-md flex-col gap-6">
        {enlaceVolver}

        <div className="flex flex-col gap-2">
          <h1 className="titular text-4xl text-foreground md:text-5xl">
            Registrar pago
          </h1>
          <div className="flex flex-col gap-0.5">
            <p className="font-semibold text-foreground">{socio.nombreCompleto}</p>
            <p className="text-sm text-muted-foreground">
              <span className={`rotulo mr-2 ${CLASE_TONO[tono]}`}>{etiqueta}</span>
              <span>{detalle}</span>
            </p>
          </div>
        </div>

        {planes.length > 0 ? (
          <FormularioPago planes={planes} accion={registrarConSocio} />
        ) : (
          <p className="text-sm text-muted-foreground">
            No hay planes activos. El dueño los crea en Ajustes → Planes.
          </p>
        )}
      </div>
    </main>
  );
}

export default function RegistrarPagoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <ContenidoRegistrarPago params={params} />
    </Suspense>
  );
}
