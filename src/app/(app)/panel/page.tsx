import { Suspense } from "react";
import { EsqueletoPagina } from "@/components/app/esqueleto-app";
import { EstadoVacio } from "@/components/app/estado-vacio";
import { ICONOS_RUTAS } from "@/components/app/iconos-rutas";
import { requerirRol } from "@/lib/auth/contexto";

async function ContenidoPanel() {
  await requerirRol("/panel");
  return (
    <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
      <EstadoVacio
        icono={ICONOS_RUTAS["/panel"]}
        titulo="Panel del gimnasio"
        descripcion="Acá vas a ver cuánto entró este mes, quién venció y quién está por vencer."
      />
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
