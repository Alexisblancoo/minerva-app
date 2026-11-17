import { Suspense } from "react";
import { requerirRol } from "@/lib/auth/contexto";

async function ContenidoHoy() {
  await requerirRol("/hoy");
  return <main><h1>Hoy</h1></main>;
}

export default function HoyPage() { return <Suspense fallback={<main>Cargando…</main>}><ContenidoHoy /></Suspense>; }
