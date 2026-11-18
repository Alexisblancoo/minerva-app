import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { EsqueletoPagina } from "@/components/app/esqueleto-app";
import { requerirRol } from "@/lib/auth/contexto";

const SECCIONES_AJUSTES = [
  {
    href: "/ajustes/planes",
    titulo: "Planes",
    descripcion: "Duración y precio de lo que cobrás",
  },
] as const;

async function ContenidoAjustes() {
  await requerirRol("/ajustes");

  return (
    <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
      <div className="flex w-full max-w-2xl flex-col gap-6">
        <h1 className="titular text-4xl text-foreground md:text-5xl">Ajustes</h1>

        <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
          {SECCIONES_AJUSTES.map((seccion) => (
            <li key={seccion.href}>
              <Link
                href={seccion.href}
                className="flex min-h-14 items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-muted"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-foreground">{seccion.titulo}</p>
                  <p className="text-sm text-muted-foreground">{seccion.descripcion}</p>
                </div>
                <ChevronRight
                  className="size-5 shrink-0 text-muted-foreground"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}

export default function AjustesPage() {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <ContenidoAjustes />
    </Suspense>
  );
}
