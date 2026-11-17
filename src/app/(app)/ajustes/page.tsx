import { Suspense } from "react";
import { EsqueletoPagina } from "@/components/app/esqueleto-app";
import { EstadoVacio } from "@/components/app/estado-vacio";
import { ICONOS_RUTAS } from "@/components/app/iconos-rutas";
import { requerirRol } from "@/lib/auth/contexto";

async function ContenidoAjustes() {
  await requerirRol("/ajustes");
  return (
    <main className="flex flex-1 items-center justify-center p-4 md:p-8">
      <EstadoVacio
        icono={ICONOS_RUTAS["/ajustes"]}
        titulo="Ajustes"
        descripcion="Datos del gimnasio, planes y cuentas del personal."
      />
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
