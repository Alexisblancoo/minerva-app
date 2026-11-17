import { Suspense } from "react";
import { requerirRol } from "@/lib/auth/contexto";

async function ContenidoSocios() {
  await requerirRol("/socios");
  return <main><h1>Socios</h1></main>;
}

export default function SociosPage() { return <Suspense fallback={<main>Cargando…</main>}><ContenidoSocios /></Suspense>; }
