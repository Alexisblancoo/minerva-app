import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cargarContexto, type ContextoTenant } from "@/lib/auth/contexto-datos";
import { puedeVer, rutaInicio, type RutaApp } from "@/lib/auth/permisos";

// Con cacheComponents, Next también pre-renderiza en el pedido; el cliente de
// Supabase lee Date.now() al cargar la sesión y eso rompe ese pre-render.
// connection() marca que esto se resuelve en el pedido.
export const getContexto = cache(async () => {
  await connection();
  return cargarContexto(await createSupabaseServerClient());
});

export async function requerirContexto(): Promise<ContextoTenant> {
  const contexto = await getContexto();
  if (!contexto) redirect("/login");
  if (contexto === "sin-membresia") redirect("/sin-acceso");
  return contexto;
}

export async function requerirRol(href: RutaApp["href"]): Promise<ContextoTenant> {
  const contexto = await requerirContexto();
  if (!puedeVer(contexto.rol, href)) redirect(rutaInicio(contexto.rol));
  return contexto;
}
