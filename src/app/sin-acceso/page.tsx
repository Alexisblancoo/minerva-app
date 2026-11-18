import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cerrarSesion } from "@/lib/auth/acciones";
import { getContexto } from "@/lib/auth/contexto";

async function SinAccesoContenido() {
  const contexto = await getContexto();
  if (!contexto) redirect("/login");
  if (contexto !== "sin-membresia") redirect("/");
  return (
    <main className="flex flex-1 flex-col justify-center gap-6 px-6 py-12 md:px-12">
      <h1 className="titular text-[clamp(3rem,14vw,5.5rem)]">Sin gimnasio activo</h1>
      <p className="max-w-[36ch] text-base leading-relaxed text-muted-foreground">Tu cuenta no tiene un gimnasio activo. Hablá con el dueño de tu gimnasio.</p>
      <form action={cerrarSesion}>
        <Button type="submit" variant="outline">Cerrar sesión</Button>
      </form>
    </main>
  );
}

export default function SinAccesoPage() { return <Suspense fallback={<main className="p-6">Cargando…</main>}><SinAccesoContenido /></Suspense>; }
