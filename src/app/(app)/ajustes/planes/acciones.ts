"use server";
import { redirect } from "next/navigation";
import { requerirRol } from "@/lib/auth/contexto";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { aEstadoFormulario, type EstadoFormulario } from "@/lib/datos/formulario";
import { crearPlan, editarPlan, cambiarEstadoPlan } from "@/lib/planes/datos";
const entrada = (f: FormData) => ({ nombre: f.get("nombre"), duracionUnidad: f.get("duracionUnidad"), duracionCantidad: f.get("duracionCantidad"), precioBs: f.get("precioBs") });
export async function crearPlanAccion(_prev: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  const contexto = await requerirRol("/ajustes"); const supabase = await createSupabaseServerClient(); const r = await crearPlan(supabase, contexto.tenantId, entrada(formData));
  if (r.ok) redirect("/ajustes/planes"); return aEstadoFormulario(r);
}
export async function editarPlanAccion(planId: string, _prev: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  await requerirRol("/ajustes"); const supabase = await createSupabaseServerClient(); const r = await editarPlan(supabase, planId, entrada(formData));
  if (r.ok) redirect("/ajustes/planes"); return aEstadoFormulario(r);
}
export async function cambiarEstadoPlanAccion(planId: string, activo: boolean): Promise<void> {
  await requerirRol("/ajustes"); const supabase = await createSupabaseServerClient(); await cambiarEstadoPlan(supabase, planId, activo); redirect("/ajustes/planes");
}
