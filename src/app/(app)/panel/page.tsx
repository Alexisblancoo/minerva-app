import { Suspense } from "react";
import Link from "next/link";
import { EsqueletoPagina } from "@/components/app/esqueleto-app";
import { Button } from "@/components/ui/button";
import { requerirRol } from "@/lib/auth/contexto";
import {
  listarPorVencer,
  listarVencidos,
  obtenerResumen,
  type SocioAlerta,
} from "@/lib/panel/datos";
import type { TonoEstado } from "@/lib/socios/estado";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const CLASE_TONO: Record<TonoEstado, string> = {
  ok: "text-estado-ok",
  aviso: "text-estado-aviso",
  vencido: "text-destructive",
  neutro: "text-muted-foreground",
};

const MESES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
] as const;

const formatoEnteroBo = new Intl.NumberFormat("es-BO", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const formatoDecimalBo = new Intl.NumberFormat("es-BO", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatearMontoBs(montoBs: number): string {
  const esEntero = Math.round(montoBs * 100) % 100 === 0;
  const numero = esEntero
    ? formatoEnteroBo.format(Math.round(montoBs))
    : formatoDecimalBo.format(montoBs);
  return `${numero} Bs`;
}

function obtenerNombreMes(hoyISO: string): string {
  const mes = Number(hoyISO.split("-")[1]);
  return MESES[mes - 1] ?? "Panel";
}

function FilaSocioAlerta({ socio }: { socio: SocioAlerta }) {
  return (
    <li className="flex items-center justify-between gap-2 pr-3">
      <Link
        href={`/socios/${socio.id}`}
        className="flex min-h-16 min-w-0 flex-1 flex-col justify-center gap-1 py-3 pl-4 pr-2 transition-colors hover:bg-muted"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <span className="font-semibold text-foreground">
            {socio.nombreCompleto}
          </span>
          <span className={`rotulo shrink-0 text-right ${CLASE_TONO[socio.tono]}`}>
            {socio.etiqueta}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">{socio.detalle}</p>
      </Link>
      <Button asChild variant="outline" className="h-11 shrink-0 px-3">
        <a
          href={`tel:${socio.telefono}`}
          aria-label={`Llamar a ${socio.nombreCompleto}`}
        >
          Llamar
        </a>
      </Button>
    </li>
  );
}

async function ContenidoPanel() {
  const contexto = await requerirRol("/panel");
  const supabase = await createSupabaseServerClient();
  const resResumen = await obtenerResumen(supabase, contexto.tenantId);

  if (!resResumen.ok) {
    return (
      <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
        <div className="flex w-full max-w-2xl flex-col gap-6">
          <h1 className="titular text-4xl text-foreground md:text-5xl">Panel</h1>
          <p role="alert" className="text-sm font-semibold text-destructive">
            No pudimos cargar el panel. Probá de nuevo.
          </p>
        </div>
      </main>
    );
  }

  const resumen = resResumen.datos;
  const [resVencidos, resPorVencer] = await Promise.all([
    listarVencidos(supabase, { hoy: resumen.hoy }),
    listarPorVencer(supabase, { hoy: resumen.hoy }),
  ]);

  if (!resVencidos.ok || !resPorVencer.ok) {
    return (
      <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
        <div className="flex w-full max-w-2xl flex-col gap-6">
          <h1 className="titular text-4xl text-foreground md:text-5xl">
            {obtenerNombreMes(resumen.hoy)}
          </h1>
          <p role="alert" className="text-sm font-semibold text-destructive">
            No pudimos cargar el panel. Probá de nuevo.
          </p>
        </div>
      </main>
    );
  }

  const vencidos = resVencidos.datos;
  const porVencer = resPorVencer.datos;
  const nombreMes = obtenerNombreMes(resumen.hoy);

  return (
    <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
      <div className="flex w-full max-w-2xl flex-col gap-6">
        <h1 className="titular text-4xl text-foreground md:text-5xl">
          {nombreMes}
        </h1>

        <section aria-label="Ingresos del mes" className="flex flex-col gap-2">
          <p className="rotulo text-muted-foreground">Ingresos del mes</p>
          <p className="titular text-[clamp(3.5rem,16vw,6rem)] tabular-nums text-foreground">
            {formatearMontoBs(resumen.ingresosMesBs)}
          </p>
          <p className="text-sm tabular-nums text-muted-foreground">
            {resumen.pagosMes} {resumen.pagosMes === 1 ? "pago" : "pagos"} · el mes pasado:{" "}
            {formatearMontoBs(resumen.ingresosMesAnteriorBs)}
          </p>
        </section>

        <div className="grid grid-cols-2 divide-x divide-border overflow-hidden rounded-md border border-border bg-card">
          <a
            href="#deben"
            className="flex min-h-20 flex-col justify-between gap-2 p-4 transition-colors hover:bg-muted"
          >
            <span className="rotulo text-muted-foreground">Deben</span>
            <span
              className={`titular text-4xl tabular-nums ${
                resumen.vencidos > 0 ? "text-destructive" : "text-foreground"
              }`}
            >
              {resumen.vencidos}
            </span>
          </a>
          <a
            href="#vencen"
            className="flex min-h-20 flex-col justify-between gap-2 p-4 transition-colors hover:bg-muted"
          >
            <span className="rotulo text-muted-foreground">
              Vencen esta semana
            </span>
            <span
              className={`titular text-4xl tabular-nums ${
                resumen.vencenSemana > 0 ? "text-estado-aviso" : "text-foreground"
              }`}
            >
              {resumen.vencenSemana}
            </span>
          </a>
        </div>

        <section
          id="deben"
          aria-labelledby="deben-titulo"
          className="flex scroll-mt-16 flex-col gap-3"
        >
          <h2 id="deben-titulo" className="titular text-2xl text-foreground">
            Deben
          </h2>
          {vencidos.length > 0 ? (
            <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
              {vencidos.map((socio) => (
                <FilaSocioAlerta key={socio.id} socio={socio} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nadie debe. Buen mes.
            </p>
          )}
        </section>

        <section
          id="vencen"
          aria-labelledby="vencen-titulo"
          className="flex scroll-mt-16 flex-col gap-3"
        >
          <h2 id="vencen-titulo" className="titular text-2xl text-foreground">
            Vencen esta semana
          </h2>
          {porVencer.length > 0 ? (
            <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
              {porVencer.map((socio) => (
                <FilaSocioAlerta key={socio.id} socio={socio} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nadie vence en los próximos 7 días.
            </p>
          )}
        </section>

        <div className="flex flex-col gap-2">
          <Button asChild variant="outline" className="h-11 w-full">
            <a href={`/api/pagos/exportar?${new URLSearchParams({ mes: resumen.hoy.slice(0, 7) })}`} download>
              Descargar pagos de {nombreMes}
            </a>
          </Button>
          <p className="text-sm text-muted-foreground">
            Se abre en Excel. Sirve para tu contador.
          </p>
        </div>

        <p className="text-sm tabular-nums text-muted-foreground">
          Activos: {resumen.sociosActivos} socios
        </p>
      </div>
    </main>
  );
}

export default function PanelPage() {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <ContenidoPanel />
    </Suspense>
  );
}
