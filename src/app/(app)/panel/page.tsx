import { Suspense } from "react";
import { requerirRol } from "@/lib/auth/contexto";

async function ContenidoPanel() {
  await requerirRol("/panel");
  return <main><h1>Panel</h1></main>;
}

export default function PanelPage() { return <Suspense fallback={<main>Cargando…</main>}><ContenidoPanel /></Suspense>; }
