import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { EsqueletoPagina } from "@/components/app/esqueleto-app";
import { EstadoVacio } from "@/components/app/estado-vacio";
import { ICONOS_RUTAS } from "@/components/app/iconos-rutas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requerirRol } from "@/lib/auth/contexto";
import {
  buscarSocios,
  contarSocios,
  type ConteoSocios,
  type FiltroSocios,
  type OrdenSocios,
  type SocioResumen,
} from "@/lib/socios/datos";
import { describirEstado, type TonoEstado } from "@/lib/socios/estado";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hoyEnLaPaz, type FechaISO } from "@/lib/vigencia";

const CLASE_TONO: Record<TonoEstado, string> = {
  ok: "text-estado-ok",
  aviso: "text-estado-aviso",
  vencido: "text-destructive",
  neutro: "text-muted-foreground",
};

const FILTROS: { valor: FiltroSocios; etiqueta: string }[] = [
  { valor: "todos", etiqueta: "Todos" },
  { valor: "deben", etiqueta: "Deben" },
  { valor: "vencen_pronto", etiqueta: "Vencen pronto" },
  { valor: "al_dia", etiqueta: "Al día" },
  { valor: "sin_pago", etiqueta: "Sin pago" },
];

const ORDENES: { valor: OrdenSocios; etiqueta: string }[] = [
  { valor: "vencimiento", etiqueta: "Vencen primero" },
  { valor: "nombre", etiqueta: "Por nombre" },
];

function parsearFiltro(raw: string | undefined): FiltroSocios {
  if (
    raw === "deben" ||
    raw === "vencen_pronto" ||
    raw === "al_dia" ||
    raw === "sin_pago"
  ) {
    return raw;
  }
  return "todos";
}

function parsearOrden(raw: string | undefined): OrdenSocios {
  return raw === "nombre" ? "nombre" : "vencimiento";
}

function armarHrefSocios(opciones: {
  q: string;
  incluirInactivos: boolean;
  filtro: FiltroSocios;
  orden: OrdenSocios;
}): string {
  const params = new URLSearchParams();
  if (opciones.q) params.set("q", opciones.q);
  if (opciones.incluirInactivos) params.set("incluirInactivos", "1");
  if (opciones.filtro !== "todos") params.set("filtro", opciones.filtro);
  if (opciones.orden !== "vencimiento") params.set("orden", opciones.orden);
  const query = params.toString();
  return query ? `/socios?${query}` : "/socios";
}

function FilaSocio({ socio, hoy }: { socio: SocioResumen; hoy: FechaISO }) {
  const { etiqueta, detalle, tono } = describirEstado(hoy, socio.fechaVencimiento);
  const inactivo = socio.estado === "inactivo";
  const textoPlanYDetalle = socio.planActual
    ? `${socio.planActual} · ${detalle}`
    : detalle;

  return (
    <li>
      <Link
        href={`/socios/${socio.id}`}
        className="flex min-h-16 items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-muted"
      >
        <div className="min-w-0">
          <p
            className={
              inactivo
                ? "font-semibold text-muted-foreground"
                : "font-semibold text-foreground"
            }
          >
            {socio.nombreCompleto}
          </p>
          <p className="text-sm text-muted-foreground">
            {inactivo ? `Dado de baja · ${textoPlanYDetalle}` : textoPlanYDetalle}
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

type SearchParamsSocios = {
  q?: string | string[];
  incluirInactivos?: string | string[];
  filtro?: string | string[];
  orden?: string | string[];
};

async function ContenidoSocios({
  searchParams,
}: {
  searchParams: Promise<SearchParamsSocios>;
}) {
  await requerirRol("/socios");
  const params = await searchParams;
  const qRaw = Array.isArray(params.q) ? params.q[0] : params.q;
  const q = (qRaw ?? "").trim();
  const inactivosRaw = Array.isArray(params.incluirInactivos)
    ? params.incluirInactivos[0]
    : params.incluirInactivos;
  const incluirInactivos = inactivosRaw === "1";
  const filtroRaw = Array.isArray(params.filtro) ? params.filtro[0] : params.filtro;
  const filtro = parsearFiltro(filtroRaw);
  const ordenRaw = Array.isArray(params.orden) ? params.orden[0] : params.orden;
  const orden = parsearOrden(ordenRaw);

  const hoy = hoyEnLaPaz(new Date());
  const supabase = await createSupabaseServerClient();
  const [resultado, resultadoConteos] = await Promise.all([
    buscarSocios(supabase, { q, incluirInactivos, filtro, orden, hoy }),
    contarSocios(supabase, { hoy, incluirInactivos }),
  ]);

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
  const conteos: ConteoSocios | null = resultadoConteos.ok
    ? resultadoConteos.datos
    : null;
  const sinSociosEnAbsoluto =
    socios.length === 0 &&
    !q &&
    !incluirInactivos &&
    filtro === "todos" &&
    (conteos === null || conteos.todos === 0);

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

  const etiquetaFiltroActivo =
    FILTROS.find((f) => f.valor === filtro)?.etiqueta ?? "Todos";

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
          {filtro !== "todos" && (
            <input type="hidden" name="filtro" value={filtro} />
          )}
          {orden !== "vencimiento" && (
            <input type="hidden" name="orden" value={orden} />
          )}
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

        <div className="flex flex-col gap-3">
          <nav
            aria-label="Filtrar socios por estado"
            className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0"
          >
            {FILTROS.map((item) => {
              const activo = filtro === item.valor;
              const cantidad = conteos ? conteos[item.valor] : null;
              return (
                <Link
                  key={item.valor}
                  href={armarHrefSocios({
                    q,
                    incluirInactivos,
                    filtro: item.valor,
                    orden,
                  })}
                  aria-current={activo ? "page" : undefined}
                  className={
                    activo
                      ? "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-md bg-foreground px-3.5 text-sm font-semibold whitespace-nowrap text-background"
                      : "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-sm font-semibold whitespace-nowrap text-foreground transition-colors hover:bg-muted"
                  }
                >
                  <span>{item.etiqueta}</span>
                  {cantidad !== null && (
                    <span
                      className={
                        activo
                          ? "tabular-nums text-background/80"
                          : "tabular-nums text-muted-foreground"
                      }
                    >
                      ({cantidad})
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div
            role="group"
            aria-label="Ordenar lista"
            className="flex flex-wrap items-center gap-2"
          >
            <span className="rotulo text-muted-foreground">Orden</span>
            {ORDENES.map((item) => {
              const activo = orden === item.valor;
              return (
                <Link
                  key={item.valor}
                  href={armarHrefSocios({
                    q,
                    incluirInactivos,
                    filtro,
                    orden: item.valor,
                  })}
                  aria-current={activo ? "true" : undefined}
                  className={
                    activo
                      ? "inline-flex h-11 items-center rounded-md bg-foreground px-3 text-sm font-semibold text-background"
                      : "inline-flex h-11 items-center rounded-md border border-border bg-card px-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
                  }
                >
                  {item.etiqueta}
                </Link>
              );
            })}
          </div>
        </div>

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
        ) : filtro !== "todos" ? (
          <p className="text-sm text-muted-foreground">
            No hay socios en {etiquetaFiltroActivo}.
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
  searchParams: Promise<SearchParamsSocios>;
}) {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <ContenidoSocios searchParams={searchParams} />
    </Suspense>
  );
}
