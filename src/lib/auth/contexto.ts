import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cargarContexto, type ContextoTenant } from "@/lib/auth/contexto-datos";
import { puedeVer, rutaInicio, type RutaApp } from "@/lib/auth/permisos";

export const getContexto = cache(async () => cargarContexto(await createSupabaseServerClient()));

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
