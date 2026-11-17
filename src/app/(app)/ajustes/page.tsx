import { Suspense } from "react";
import { requerirRol } from "@/lib/auth/contexto";

async function ContenidoAjustes() {
  await requerirRol("/ajustes");
  return <main><h1>Ajustes</h1></main>;
}

export default function AjustesPage() { return <Suspense fallback={<main>Cargando…</main>}><ContenidoAjustes /></Suspense>; }
