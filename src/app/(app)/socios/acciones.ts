"use server";
import { redirect } from "next/navigation";
import { requerirRol } from "@/lib/auth/contexto";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { aEstadoFormulario, type EstadoFormulario } from "@/lib/datos/formulario";
import { crearSocio, editarSocio, cambiarEstadoSocio } from "@/lib/socios/datos";
const entrada = (f: FormData) => ({ nombreCompleto: f.get("nombreCompleto"), telefono: f.get("telefono"), documento: f.get("documento") });
export async function crearSocioAccion(_prev: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  const contexto = await requerirRol("/socios"); const supabase = await createSupabaseServerClient();
  const r = await crearSocio(supabase, contexto.tenantId, entrada(formData)); if (r.ok) redirect(`/socios/${r.datos.id}`); return aEstadoFormulario(r);
}
export async function editarSocioAccion(socioId: string, _prev: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  await requerirRol("/socios"); const supabase = await createSupabaseServerClient();
  const r = await editarSocio(supabase, socioId, entrada(formData)); if (r.ok) redirect(`/socios/${socioId}`); return aEstadoFormulario(r);
}
export async function cambiarEstadoSocioAccion(socioId: string, estado: "activo" | "inactivo"): Promise<void> {
  await requerirRol("/socios"); const supabase = await createSupabaseServerClient(); await cambiarEstadoSocio(supabase, socioId, estado); redirect(`/socios/${socioId}`);
}
