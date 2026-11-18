"use server";
import { redirect } from "next/navigation";
import { requerirRol } from "@/lib/auth/contexto";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { aEstadoFormulario, type EstadoFormulario } from "@/lib/datos/formulario";
import { registrarPago } from "@/lib/pagos/datos";
export async function registrarPagoAccion(socioId: string, _prev: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  await requerirRol("/pagos"); const supabase = await createSupabaseServerClient();
  const r = await registrarPago(supabase, { socioId, planId: formData.get("planId"), metodo: formData.get("metodo"), montoBs: formData.get("montoBs") });
  if (r.ok) redirect(`/socios/${socioId}?pago=ok`); return aEstadoFormulario(r);
}
