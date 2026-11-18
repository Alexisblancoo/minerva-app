import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { EsqueletoPagina } from "@/components/app/esqueleto-app";
import { EstadoVacio } from "@/components/app/estado-vacio";
import { ICONOS_RUTAS } from "@/components/app/iconos-rutas";
import { requerirRol } from "@/lib/auth/contexto";
import { listarPagos, type PagoResumen } from "@/lib/pagos/datos";
import { METODOS_PAGO } from "@/lib/pagos/esquemas";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const ETIQUETA_METODO: Record<string, string> = Object.fromEntries(
  METODOS_PAGO.map((m) => [m.valor, m.etiqueta]),
);

const formatoFechaHoraLaPaz = new Intl.DateTimeFormat("es-BO", {
  timeZone: "America/La_Paz",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function formatearMontoBs(montoBs: number): string {
  const numero = Number.isInteger(montoBs) ? String(montoBs) : montoBs.toFixed(2);
  return `${numero} Bs`;
}

function FilaPago({ pago }: { pago: PagoResumen }) {
  const metodo = ETIQUETA_METODO[pago.metodo] ?? pago.metodo;
  const fechaHora = formatoFechaHoraLaPaz.format(new Date(pago.paidAt));

  return (
    <li>
      <Link
        href={`/socios/${pago.socioId}`}
        className="flex min-h-16 items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-muted"
      >
        <div className="min-w-0">
          <p className="font-semibold text-foreground">{pago.socioNombre}</p>
          <p className="text-sm tabular-nums text-muted-foreground">
            {pago.planNombre} · {metodo} · {fechaHora}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="titular text-right text-2xl tabular-nums text-foreground">
            {formatearMontoBs(pago.montoBs)}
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

async function ContenidoPagos() {
  await requerirRol("/pagos");
  const supabase = await createSupabaseServerClient();
  const resultado = await listarPagos(supabase);

  if (!resultado.ok) {
    return (
      <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
        <div className="flex w-full max-w-2xl flex-col gap-6">
          <h1 className="titular text-4xl text-foreground md:text-5xl">Pagos</h1>
          <p role="alert" className="text-sm font-semibold text-destructive">
            No pudimos cargar los pagos. Probá de nuevo.
          </p>
        </div>
      </main>
    );
  }

  const pagos = resultado.datos;

  if (pagos.length === 0) {
    return (
      <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
        <div className="flex w-full max-w-2xl flex-col gap-6">
          <EstadoVacio
            icono={ICONOS_RUTAS["/pagos"]}
            titulo="Pagos"
            descripcion="Todavía no hay pagos registrados. Cobrá el primero desde la ficha de un socio."
          />
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
      <div className="flex w-full max-w-2xl flex-col gap-6">
        <h1 className="titular text-4xl text-foreground md:text-5xl">Pagos</h1>

        <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
          {pagos.map((pago) => (
            <FilaPago key={pago.id} pago={pago} />
          ))}
        </ul>
      </div>
    </main>
  );
}

export default function PagosPage() {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <ContenidoPagos />
    </Suspense>
  );
}
