import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cerrarSesion } from "@/lib/auth/acciones";
import { getContexto } from "@/lib/auth/contexto";

async function SinAccesoContenido() {
  const contexto = await getContexto();
  if (!contexto) redirect("/login");
  if (contexto !== "sin-membresia") redirect("/");
  return <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6"><p>Tu cuenta no tiene un gimnasio activo. Hablá con el dueño de tu gimnasio.</p><form action={cerrarSesion}><Button type="submit">Cerrar sesión</Button></form></main>;
}

export default function SinAccesoPage() { return <Suspense fallback={<main className="p-6">Cargando…</main>}><SinAccesoContenido /></Suspense>; }
