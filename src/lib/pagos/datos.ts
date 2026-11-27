import { esquemaPago } from "./esquemas";
import { exito, fallo, mapearError, type ClienteDatos } from "@/lib/datos/comun";
import type { Resultado } from "@/lib/datos/resultado";
import { rangoDelMes, type FilaExportable } from "./exportar";
export type PagoRegistrado = { id: string; fechaInicio: string; fechaVencimiento: string; montoBs: number };
export type PagoResumen = { id: string; paidAt: string; montoBs: number; metodo: string; socioId: string; socioNombre: string; planNombre: string };
export async function registrarPago(s: ClienteDatos, entrada: unknown): Promise<Resultado<PagoRegistrado>> {
  const p = esquemaPago.safeParse(entrada);
  if (!p.success) return fallo("validacion", Object.fromEntries(p.error.issues.map(i => [String(i.path[0] ?? "formulario"), i.message])));
  const { data, error } = await s.rpc("registrar_pago", { p_socio_id: p.data.socioId, p_plan_id: p.data.planId, p_metodo: p.data.metodo, ...(p.data.montoBs === undefined ? {} : { p_monto_bs: p.data.montoBs }) });
  if (error) {
    const m = error.message;
    if (m.includes("socio_no_encontrado")) return fallo("no_encontrado");
    if (m.includes("plan_no_valido")) return fallo("validacion", { planId: "Ese plan no está disponible." });
    if (m.includes("metodo_no_valido")) return fallo("validacion", { metodo: "Elegí cómo pagó." });
    if (m.includes("monto_no_valido")) return fallo("validacion", { montoBs: "El monto no puede ser negativo." });
    return fallo(mapearError(error));
  }
  return data ? exito({ id: data.id, fechaInicio: data.fecha_inicio, fechaVencimiento: data.fecha_vencimiento, montoBs: data.monto_bs }) : fallo("servicio");
}
export async function listarPagos(s: ClienteDatos, opciones: { limite?: number } = {}): Promise<Resultado<PagoResumen[]>> {
  const { data, error } = await s.from("pagos").select("id,paid_at,monto_bs,metodo,socio_id,socios(nombre_completo),planes(nombre)").order("paid_at", { ascending: false }).limit(opciones.limite ?? 50);
  if (error) return fallo(mapearError(error));
  return exito((data ?? []).flatMap(p => !p.socios || Array.isArray(p.socios) || !p.planes || Array.isArray(p.planes) ? [] : [{ id: p.id, paidAt: p.paid_at, montoBs: p.monto_bs, metodo: p.metodo, socioId: p.socio_id, socioNombre: p.socios.nombre_completo, planNombre: p.planes.nombre }]));
}

export async function listarPagosDelMes(s: ClienteDatos, mes: string): Promise<Resultado<FilaExportable[]>> {
  let rango: ReturnType<typeof rangoDelMes>;
  try {
    rango = rangoDelMes(mes);
  } catch {
    return fallo("validacion");
  }
  const { data, error } = await s.from("pagos")
    .select("paid_at,monto_bs,metodo,fecha_inicio,fecha_vencimiento,socios(nombre_completo,documento),planes(nombre)")
    .gte("paid_at", rango.desdeUtc)
    .lt("paid_at", rango.hastaUtc)
    .order("paid_at", { ascending: true });
  if (error) return fallo(mapearError(error));
  return exito((data ?? []).flatMap((pago) => {
    if (!pago.socios || Array.isArray(pago.socios) || !pago.planes || Array.isArray(pago.planes)) return [];
    return [{
      paidAt: pago.paid_at,
      socioNombre: pago.socios.nombre_completo,
      documento: pago.socios.documento,
      planNombre: pago.planes.nombre,
      montoBs: pago.monto_bs,
      metodo: pago.metodo,
      fechaInicio: pago.fecha_inicio,
      fechaVencimiento: pago.fecha_vencimiento,
    }];
  }));
}
