import { esquemaBusqueda, esquemaSocio, limpiarBusqueda } from "./esquemas";
import { exito, fallo, mapearError, UUID, type ClienteDatos } from "@/lib/datos/comun";
import type { Resultado } from "@/lib/datos/resultado";
export type SocioResumen = { id: string; nombreCompleto: string; telefono: string; documento: string | null; estado: "activo" | "inactivo"; fechaVencimiento: string | null };
export type PagoDeSocio = { id: string; paidAt: string; montoBs: number; metodo: string; fechaInicio: string; fechaVencimiento: string; planNombre: string };
export type SocioDetalle = SocioResumen & { pagos: PagoDeSocio[] };
type Fila = { id: string; nombre_completo: string; telefono_whatsapp: string; documento: string | null; estado: string; fecha_vencimiento_actual: string | null };
const mapear = (f: Fila): SocioResumen => ({ id: f.id, nombreCompleto: f.nombre_completo, telefono: f.telefono_whatsapp, documento: f.documento, estado: f.estado as "activo" | "inactivo", fechaVencimiento: f.fecha_vencimiento_actual });
export async function buscarSocios(s: ClienteDatos, opciones: { q?: string; incluirInactivos?: boolean; limite?: number } = {}): Promise<Resultado<SocioResumen[]>> {
  const qvalid = esquemaBusqueda.safeParse({ q: opciones.q ?? "" });
  if (!qvalid.success) return fallo("validacion", { q: qvalid.error.issues[0]?.message ?? "Revisá la búsqueda." });
  let query = s.from("socios").select("id,nombre_completo,telefono_whatsapp,documento,estado,fecha_vencimiento_actual").order("nombre_completo").limit(opciones.limite ?? 50);
  if (!opciones.incluirInactivos) query = query.eq("estado", "activo");
  const q = limpiarBusqueda(qvalid.data.q);
  if (q) {
    const seguro = q.replace(/[%_]/g, "\\$&");
    query = query.or(`nombre_completo.ilike.%${seguro}%,documento.ilike.${seguro}%`);
  }
  const { data, error } = await query;
  return error ? fallo(mapearError(error)) : exito((data ?? []).map(mapear));
}
export async function obtenerSocio(s: ClienteDatos, id: string): Promise<Resultado<SocioDetalle>> {
  if (!UUID.test(id)) return fallo("no_encontrado");
  const { data, error } = await s.from("socios").select("id,nombre_completo,telefono_whatsapp,documento,estado,fecha_vencimiento_actual,pagos(id,paid_at,monto_bs,metodo,fecha_inicio,fecha_vencimiento,planes(nombre))").eq("id", id).maybeSingle();
  if (error) return fallo(mapearError(error));
  if (!data) return fallo("no_encontrado");
  const pagos = (data.pagos ?? []).sort((a, b) => b.paid_at.localeCompare(a.paid_at)).slice(0, 20).flatMap(p => !p.planes || Array.isArray(p.planes) ? [] : [{ id: p.id, paidAt: p.paid_at, montoBs: p.monto_bs, metodo: p.metodo, fechaInicio: p.fecha_inicio, fechaVencimiento: p.fecha_vencimiento, planNombre: p.planes.nombre }]);
  return exito({ ...mapear(data), pagos });
}
async function guardar(s: ClienteDatos, entrada: unknown, id?: string, tenantId?: string): Promise<Resultado<{ id: string }>> {
  const p = esquemaSocio.safeParse(entrada);
  if (!p.success) return fallo("validacion", Object.fromEntries(p.error.issues.map(i => [String(i.path[0] ?? "formulario"), i.message])));
  const valores = { nombre_completo: p.data.nombreCompleto, telefono_whatsapp: p.data.telefono, documento: p.data.documento };
  const q = id ? s.from("socios").update(valores).eq("id", id) : s.from("socios").insert({ ...valores, tenant_id: tenantId ?? "" });
  const { data, error } = await q.select("id").maybeSingle();
  if (error) return error.code === "23505" ? fallo("duplicado", { documento: "Ya hay un socio con ese CI." }) : fallo(mapearError(error));
  return data ? exito({ id: data.id }) : fallo("no_encontrado");
}
export const crearSocio = (s: ClienteDatos, tenantId: string, entrada: unknown) => guardar(s, entrada, undefined, tenantId);
export const editarSocio = (s: ClienteDatos, id: string, entrada: unknown) => UUID.test(id) ? guardar(s, entrada, id) : Promise.resolve(fallo<{ id: string }>("no_encontrado"));
export async function cambiarEstadoSocio(s: ClienteDatos, id: string, estado: "activo" | "inactivo"): Promise<Resultado<{ id: string }>> {
  if (!UUID.test(id)) return fallo("no_encontrado");
  const { data, error } = await s.from("socios").update({ estado }).eq("id", id).select("id").maybeSingle();
  return error ? fallo(mapearError(error)) : data ? exito({ id: data.id }) : fallo("no_encontrado");
}
