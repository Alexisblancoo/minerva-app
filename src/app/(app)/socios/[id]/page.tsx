import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { EsqueletoPagina } from "@/components/app/esqueleto-app";
import { Button } from "@/components/ui/button";
import { requerirRol } from "@/lib/auth/contexto";
import { METODOS_PAGO } from "@/lib/pagos/esquemas";
import { obtenerSocio, type PagoDeSocio } from "@/lib/socios/datos";
import { describirEstado, type TonoEstado } from "@/lib/socios/estado";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hoyEnLaPaz } from "@/lib/vigencia";
import { cambiarEstadoSocioAccion } from "@/app/(app)/socios/acciones";

const CLASE_TONO: Record<TonoEstado, string> = {
  ok: "text-estado-ok",
  aviso: "text-estado-aviso",
  vencido: "text-destructive",
  neutro: "text-muted-foreground",
};

const ETIQUETA_METODO: Record<string, string> = Object.fromEntries(
  METODOS_PAGO.map((m) => [m.valor, m.etiqueta]),
);

function formatearMontoBs(montoBs: number): string {
  const numero = Number.isInteger(montoBs) ? String(montoBs) : montoBs.toFixed(2);
  return `${numero} Bs`;
}

function formatearFechaISOCompleta(fechaISO: string): string {
  const [a, m, d] = fechaISO.split("-");
  return `${d}/${m}/${a}`;
}

function formatearFechaISOCorta(fechaISO: string): string {
  const [, m, d] = fechaISO.split("-");
  return `${d}/${m}`;
}

function formatearPaidAtFecha(paidAt: string): string {
  const fecha = new Date(paidAt);
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/La_Paz",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(fecha);
  const obtener = (tipo: "year" | "month" | "day") =>
    partes.find((parte) => parte.type === tipo)?.value ?? "";
  return `${obtener("day")}/${obtener("month")}/${obtener("year")}`;
}

function FilaPagoSocio({ pago }: { pago: PagoDeSocio }) {
  const metodo = ETIQUETA_METODO[pago.metodo] ?? pago.metodo;

  return (
    <li className="flex items-center justify-between gap-4 px-4 py-3">
      <div className="min-w-0">
        <p className="font-semibold text-foreground">{pago.planNombre}</p>
        <p className="text-sm tabular-nums text-muted-foreground">
          {formatearPaidAtFecha(pago.paidAt)} · {metodo} · Del{" "}
          {formatearFechaISOCorta(pago.fechaInicio)} al{" "}
          {formatearFechaISOCorta(pago.fechaVencimiento)}
        </p>
      </div>
      <span className="titular shrink-0 text-right text-2xl tabular-nums text-foreground">
        {formatearMontoBs(pago.montoBs)}
      </span>
    </li>
  );
}

async function ContenidoFichaSocio({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pago?: string | string[] }>;
}) {
  await requerirRol("/socios");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const pagoParam = Array.isArray(query.pago) ? query.pago[0] : query.pago;
  const pagoOk = pagoParam === "ok";

  const hoy = hoyEnLaPaz(new Date());
  const supabase = await createSupabaseServerClient();
  const resultado = await obtenerSocio(supabase, id);

  const enlaceSocios = (
    <Link
      href="/socios"
      className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>Socios</span>
    </Link>
  );

  if (!resultado.ok) {
    if (resultado.error === "no_encontrado") notFound();
    return (
      <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
        <div className="flex w-full max-w-2xl flex-col gap-6">
          {enlaceSocios}
          <p role="alert" className="text-sm font-semibold text-destructive">
            No pudimos cargar la ficha del socio. Probá de nuevo.
          </p>
        </div>
      </main>
    );
  }

  const socio = resultado.datos;
  const { etiqueta, detalle, tono } = describirEstado(hoy, socio.fechaVencimiento);
  const inactivo = socio.estado === "inactivo";
  const cambiarEstadoConId = cambiarEstadoSocioAccion.bind(
    null,
    socio.id,
    inactivo ? "activo" : "inactivo",
  );

  return (
    <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
      <div className="flex w-full max-w-2xl flex-col gap-6">
        {enlaceSocios}

        <div className="flex flex-col gap-3">
          <h1 className="titular break-words text-4xl text-foreground md:text-5xl">
            {socio.nombreCompleto}
          </h1>
          <div className="flex flex-col gap-1">
            <p className={`titular text-3xl md:text-4xl ${CLASE_TONO[tono]}`}>
              {etiqueta}
            </p>
            <p className="text-base text-muted-foreground">{detalle}</p>
            {inactivo && (
              <p className="rotulo pt-1 text-muted-foreground">Dado de baja</p>
            )}
          </div>
        </div>

        {pagoOk && socio.fechaVencimiento && (
          <div
            role="status"
            className="rounded-md border border-estado-ok bg-card px-4 py-3 text-sm font-semibold text-foreground"
          >
            Pago registrado. Vence el {formatearFechaISOCompleta(socio.fechaVencimiento)}.
          </div>
        )}

        <Button asChild size="lg" className="w-full sm:w-auto sm:self-start">
          <Link href={`/socios/${socio.id}/pago`}>Registrar pago</Link>
        </Button>

        <dl className="grid grid-cols-1 gap-3 rounded-md border border-border bg-card p-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <dt className="text-sm text-muted-foreground">Celular (WhatsApp)</dt>
            <dd className="font-semibold tabular-nums text-foreground">
              <a
                href={`tel:${socio.telefono}`}
                className="inline-flex min-h-11 items-center underline"
              >
                {socio.telefono}
              </a>
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-sm text-muted-foreground">CI</dt>
            <dd className="inline-flex min-h-11 items-center font-semibold tabular-nums text-foreground">
              {socio.documento ?? "Sin registrar"}
            </dd>
          </div>
        </dl>

        <section className="flex flex-col gap-3" aria-labelledby="pagos-socio-titulo">
          <h2 id="pagos-socio-titulo" className="titular text-2xl text-foreground">
            Pagos
          </h2>
          {socio.pagos.length > 0 ? (
            <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
              {socio.pagos.map((pago) => (
                <FilaPagoSocio key={pago.id} pago={pago} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Todavía no registró pagos.</p>
          )}
        </section>

        <div className="flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <Button asChild variant="outline" className="w-full sm:w-auto">
            <Link href={`/socios/${socio.id}/editar`}>Editar datos</Link>
          </Button>
          <form action={cambiarEstadoConId}>
            <Button type="submit" variant="outline" className="w-full sm:w-auto">
              {inactivo ? "Volver a dar de alta" : "Dar de baja"}
            </Button>
          </form>
        </div>
      </div>
    </main>
  );
}

export default function FichaSocioPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pago?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <ContenidoFichaSocio params={params} searchParams={searchParams} />
    </Suspense>
  );
}
