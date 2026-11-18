import { esquemaPlan } from "./esquemas";
import { exito, fallo, mapearError, UUID, type ClienteDatos } from "@/lib/datos/comun";
import type { Resultado } from "@/lib/datos/resultado";
export type Plan = { id: string; nombre: string; duracionUnidad: "dias" | "meses"; duracionCantidad: number; precioBs: number; activo: boolean };
type Entrada = z.infer<typeof esquemaPlan>;
import type { z } from "zod";
function mapear(f: { id: string; nombre: string; duracion_unidad: string; duracion_cantidad: number; precio_bs: number; activo: boolean }): Plan {
  return { id: f.id, nombre: f.nombre, duracionUnidad: f.duracion_unidad as "dias" | "meses", duracionCantidad: f.duracion_cantidad, precioBs: f.precio_bs, activo: f.activo };
}
export async function listarPlanes(supabase: ClienteDatos, opciones: { soloActivos?: boolean } = {}): Promise<Resultado<Plan[]>> {
  let q = supabase.from("planes").select("id,nombre,duracion_unidad,duracion_cantidad,precio_bs,activo").order("nombre");
  if (opciones.soloActivos) q = q.eq("activo", true);
  const { data, error } = await q;
  return error ? fallo(mapearError(error)) : exito((data ?? []).map(mapear));
}
async function guardar(supabase: ClienteDatos, entrada: unknown, id?: string, tenantId?: string): Promise<Resultado<{ id: string }>> {
  const parsed = esquemaPlan.safeParse(entrada);
  if (!parsed.success) return fallo("validacion", Object.fromEntries(parsed.error.issues.map(i => [String(i.path[0] ?? "formulario"), i.message])));
  const v: Entrada = parsed.data;
  const valores = { nombre: v.nombre, duracion_unidad: v.duracionUnidad, duracion_cantidad: v.duracionCantidad, precio_bs: v.precioBs };
  const query = id ? supabase.from("planes").update(valores).eq("id", id) : supabase.from("planes").insert({ ...valores, tenant_id: tenantId ?? "" });
  const { data, error } = await query.select("id").maybeSingle();
  if (error) return error.code === "23505" ? fallo("duplicado", { nombre: "Ya hay un plan con ese nombre." }) : fallo(mapearError(error));
  return data ? exito({ id: data.id }) : fallo("no_encontrado");
}
export const crearPlan = (s: ClienteDatos, tenantId: string, entrada: unknown) => guardar(s, entrada, undefined, tenantId);
export const editarPlan = (s: ClienteDatos, id: string, entrada: unknown) => UUID.test(id) ? guardar(s, entrada, id) : Promise.resolve(fallo<{ id: string }>("no_encontrado"));
export async function cambiarEstadoPlan(s: ClienteDatos, id: string, activo: boolean): Promise<Resultado<{ id: string }>> {
  if (!UUID.test(id)) return fallo("no_encontrado");
  const { data, error } = await s.from("planes").update({ activo }).eq("id", id).select("id").maybeSingle();
  return error ? fallo(mapearError(error)) : data ? exito({ id: data.id }) : fallo("no_encontrado");
}
export function describirDuracion(p: Pick<Plan, "duracionUnidad" | "duracionCantidad">): string {
  return `${p.duracionCantidad} ${p.duracionUnidad === "meses" ? p.duracionCantidad === 1 ? "mes" : "meses" : p.duracionCantidad === 1 ? "día" : "días"}`;
}
