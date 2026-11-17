import { Suspense } from "react";
import { requerirRol } from "@/lib/auth/contexto";

async function ContenidoPagos() {
  await requerirRol("/pagos");
  return <main><h1>Pagos</h1></main>;
}

export default function PagosPage() { return <Suspense fallback={<main>Cargando…</main>}><ContenidoPagos /></Suspense>; }
