import { Suspense } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cerrarSesion } from "@/lib/auth/acciones";
import { getUsuarioActual } from "@/lib/auth/sesion";

async function EstadoSesion() {
  const usuario = await getUsuarioActual();
  return (
    <section className="flex flex-col items-center gap-4" aria-live="polite">
      {usuario ? (
        <>
          <p>Sesión iniciada como {usuario.email}</p>
          <form action={cerrarSesion}><Button type="submit">Cerrar sesión</Button></form>
        </>
      ) : (
        <Button asChild><Link href="/login">Entrar</Link></Button>
      )}
    </section>
  );
}

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Minerva</h1>
      <Suspense fallback={<p>Verificando sesión…</p>}>
        <EstadoSesion />
      </Suspense>
    </main>
  );
}
