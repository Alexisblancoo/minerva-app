import { Suspense } from "react";
import { EsqueletoPagina } from "@/components/app/esqueleto-app";
import { EstadoVacio } from "@/components/app/estado-vacio";
import { ICONOS_RUTAS } from "@/components/app/iconos-rutas";
import { requerirRol } from "@/lib/auth/contexto";

async function ContenidoPagos() {
  await requerirRol("/pagos");
  return (
    <main className="flex flex-1 items-center justify-center p-4 md:p-8">
      <EstadoVacio
        icono={ICONOS_RUTAS["/pagos"]}
        titulo="Pagos"
        descripcion="Acá vas a registrar los pagos y renovar membresías."
      />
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
