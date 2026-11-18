import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { EsqueletoPagina } from "@/components/app/esqueleto-app";
import { requerirRol } from "@/lib/auth/contexto";
import { obtenerSocio } from "@/lib/socios/datos";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { editarSocioAccion } from "@/app/(app)/socios/acciones";
import { FormularioSocio } from "@/app/(app)/socios/formulario-socio";

async function ContenidoEditarSocio({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requerirRol("/socios");
  const { id } = await params;

  const supabase = await createSupabaseServerClient();
  const resultado = await obtenerSocio(supabase, id);

  const enlaceVolver = (
    <Link
      href={`/socios/${id}`}
      className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>Volver a la ficha</span>
    </Link>
  );

  if (!resultado.ok) {
    if (resultado.error === "no_encontrado") notFound();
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

  const socio = resultado.datos;
  const editarConId = editarSocioAccion.bind(null, socio.id);

  return (
    <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
      <div className="flex w-full max-w-md flex-col gap-6">
        {enlaceVolver}

        <h1 className="titular break-words text-4xl text-foreground md:text-5xl">
          Editar datos
        </h1>

        <FormularioSocio socio={socio} accion={editarConId} />
      </div>
    </main>
  );
}

export default function EditarSocioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <ContenidoEditarSocio params={params} />
    </Suspense>
  );
}
