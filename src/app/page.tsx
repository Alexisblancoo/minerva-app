import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getContexto } from "@/lib/auth/contexto";
import { rutaInicio } from "@/lib/auth/permisos";

async function InicioProtegido() {
  const contexto = await getContexto();
  if (!contexto) redirect("/login");
  if (contexto === "sin-membresia") redirect("/sin-acceso");
  redirect(rutaInicio(contexto.rol));
  return null;
}

export default function Home() {
  return <Suspense fallback={<main className="p-6">Cargando…</main>}><InicioProtegido /></Suspense>;
}
