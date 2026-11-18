import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { EsqueletoPagina } from "@/components/app/esqueleto-app";
import { EstadoVacio } from "@/components/app/estado-vacio";
import { ICONOS_RUTAS } from "@/components/app/iconos-rutas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requerirRol } from "@/lib/auth/contexto";
import { buscarSocios, type SocioResumen } from "@/lib/socios/datos";
import { describirEstado, type TonoEstado } from "@/lib/socios/estado";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hoyEnLaPaz, type FechaISO } from "@/lib/vigencia";

const CLASE_TONO: Record<TonoEstado, string> = {
  ok: "text-estado-ok",
  aviso: "text-estado-aviso",
  vencido: "text-destructive",
  neutro: "text-muted-foreground",
};

function FilaSocio({ socio, hoy }: { socio: SocioResumen; hoy: FechaISO }) {
  const { etiqueta, detalle, tono } = describirEstado(hoy, socio.fechaVencimiento);
  const inactivo = socio.estado === "inactivo";

  return (
    <li>
      <Link
        href={`/socios/${socio.id}`}
        className="flex min-h-16 items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-muted"
      >
        <div className="min-w-0">
          <p className={inactivo ? "font-semibold text-muted-foreground" : "font-semibold text-foreground"}>
            {socio.nombreCompleto}
          </p>
          <p className="text-sm text-muted-foreground">
            {inactivo ? `Dado de baja · ${detalle}` : detalle}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className={`rotulo text-right ${CLASE_TONO[tono]}`}>
            {etiqueta}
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

async function ContenidoSocios({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; incluirInactivos?: string | string[] }>;
}) {
  await requerirRol("/socios");
  const params = await searchParams;
  const qRaw = Array.isArray(params.q) ? params.q[0] : params.q;
  const q = (qRaw ?? "").trim();
  const inactivosRaw = Array.isArray(params.incluirInactivos)
    ? params.incluirInactivos[0]
    : params.incluirInactivos;
  const incluirInactivos = inactivosRaw === "1";

  const hoy = hoyEnLaPaz(new Date());
  const supabase = await createSupabaseServerClient();
  const resultado = await buscarSocios(supabase, { q, incluirInactivos });

  if (!resultado.ok) {
    return (
      <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
        <div className="flex w-full max-w-2xl flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="titular text-4xl text-foreground md:text-5xl">Socios</h1>
            <Button asChild>
              <Link href="/socios/nuevo">Nuevo socio</Link>
            </Button>
          </div>
          <p role="alert" className="text-sm font-semibold text-destructive">
            {resultado.campos?.q ?? "No pudimos cargar los socios. Probá de nuevo."}
          </p>
        </div>
      </main>
    );
  }

  const socios = resultado.datos;
  const sinSociosEnAbsoluto = socios.length === 0 && !q && !incluirInactivos;

  if (sinSociosEnAbsoluto) {
    return (
      <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
        <div className="flex w-full max-w-2xl flex-col gap-6">
          <EstadoVacio
            icono={ICONOS_RUTAS["/socios"]}
            titulo="Socios"
            descripcion="Todavía no hay socios. Registrá el primero con Nuevo socio."
          />
          <Button asChild className="self-start">
            <Link href="/socios/nuevo">Nuevo socio</Link>
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
      <div className="flex w-full max-w-2xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="titular text-4xl text-foreground md:text-5xl">Socios</h1>
          <Button asChild>
            <Link href="/socios/nuevo">Nuevo socio</Link>
          </Button>
        </div>

        <form method="get" action="/socios" className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Nombre o CI"
              aria-label="Buscar socio por nombre o CI"
              autoFocus={Boolean(q)}
              className="h-12 flex-1"
            />
            <Button type="submit" size="lg">
              Buscar
            </Button>
          </div>
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 self-start text-sm font-medium text-foreground select-none">
            <input
              type="checkbox"
              name="incluirInactivos"
              value="1"
              defaultChecked={incluirInactivos}
              className="size-4 rounded-sm border border-input accent-primary"
            />
            <span>Ver también dados de baja</span>
          </label>
        </form>

        {socios.length > 0 ? (
          <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
            {socios.map((socio) => (
              <FilaSocio key={socio.id} socio={socio} hoy={hoy} />
            ))}
          </ul>
        ) : q ? (
          <p className="text-sm text-muted-foreground">
            No encontramos a {q}. Revisá cómo se escribe o buscá por CI.
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Todavía no hay socios. Registrá el primero con Nuevo socio.
          </p>
        )}
      </div>
    </main>
  );
}

export default function SociosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; incluirInactivos?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <ContenidoSocios searchParams={searchParams} />
    </Suspense>
  );
}
