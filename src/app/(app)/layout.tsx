import { Suspense, type ReactNode } from "react";
import { EncabezadoApp } from "@/components/app/encabezado-app";
import { EsqueletoApp } from "@/components/app/esqueleto-app";
import { NavegacionApp } from "@/components/app/navegacion-app";
import { requerirContexto } from "@/lib/auth/contexto";

async function MarcoSesion() {
  const contexto = await requerirContexto();

  return (
    <>
      <EncabezadoApp
        tenantNombre={contexto.tenantNombre}
        email={contexto.usuario.email}
      />
      <NavegacionApp rol={contexto.rol} />
    </>
  );
}

export default function AppLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <div className="flex flex-1 flex-col bg-background text-foreground md:grid md:grid-cols-[14rem_1fr] md:grid-rows-[3.5rem_1fr]">
      <Suspense fallback={<EsqueletoApp />}>
        <MarcoSesion />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:col-start-2 md:row-start-2 md:pb-0">
        {children}
      </div>
    </div>
  );
}
