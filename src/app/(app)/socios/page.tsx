import { Suspense } from "react";
import { EsqueletoPagina } from "@/components/app/esqueleto-app";
import { EstadoVacio } from "@/components/app/estado-vacio";
import { ICONOS_RUTAS } from "@/components/app/iconos-rutas";
import { requerirRol } from "@/lib/auth/contexto";

async function ContenidoSocios() {
  await requerirRol("/socios");
  return (
    <main className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12">
      <EstadoVacio
        icono={ICONOS_RUTAS["/socios"]}
        titulo="Socios"
        descripcion="Todavía no hay socios cargados. Pronto vas a poder registrarlos desde acá."
      />
    </main>
  );
}

export default function SociosPage() {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <ContenidoSocios />
    </Suspense>
  );
}
