import { Suspense } from "react";
import { EsqueletoPagina } from "@/components/app/esqueleto-app";
import { EstadoVacio } from "@/components/app/estado-vacio";
import { ICONOS_RUTAS } from "@/components/app/iconos-rutas";
import { requerirRol } from "@/lib/auth/contexto";

async function ContenidoHoy() {
  await requerirRol("/hoy");
  return (
    <main className="flex flex-1 items-center justify-center p-4 md:p-8">
      <EstadoVacio
        icono={ICONOS_RUTAS["/hoy"]}
        titulo="Hoy"
        descripcion="Acá vas a buscar a un socio en la puerta y ver al instante si está al día."
      />
    </main>
  );
}

export default function HoyPage() {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <ContenidoHoy />
    </Suspense>
  );
}
