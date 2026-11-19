import { esquemaBusqueda, esquemaSocio, limpiarBusqueda, sinAcentos } from "./esquemas";
import { exito, fallo, mapearError, UUID, type ClienteDatos } from "@/lib/datos/comun";
import type { Resultado } from "@/lib/datos/resultado";
import type { FechaISO } from "@/lib/vigencia";

export type FiltroSocios = "todos" | "deben" | "vencen_pronto" | "al_dia" | "sin_pago";
export type OrdenSocios = "vencimiento" | "nombre";
export type ConteoSocios = Record<Exclude<FiltroSocios, "todos"> | "todos", number>;
export type SocioResumen = {
  id: string;
  nombreCompleto: string;
  telefono: string;
  documento: string | null;
  estado: "activo" | "inactivo";
  fechaVencimiento: string | null;
  planActual: string | null;
};
export type PagoDeSocio = {
  id: string;
  paidAt: string;
  montoBs: number;
  metodo: string;
  fechaInicio: string;
  fechaVencimiento: string;
  planNombre: string;
};
export type SocioDetalle = SocioResumen & { pagos: PagoDeSocio[] };

type RelacionPlan = { nombre: string } | { nombre: string }[] | null;
type Fila = {
  id: string;
  nombre_completo: string;
  telefono_whatsapp: string;
  documento: string | null;
  estado: string;
  fecha_vencimiento_actual: string | null;
  planes: RelacionPlan;
};

function nombrePlan(relacion: RelacionPlan): string | null {
  if (!relacion || Array.isArray(relacion)) return null;
  return relacion.nombre;
}

const mapear = (f: Fila): SocioResumen => ({
  id: f.id,
  nombreCompleto: f.nombre_completo,
  telefono: f.telefono_whatsapp,
  documento: f.documento,
  estado: f.estado as "activo" | "inactivo",
  fechaVencimiento: f.fecha_vencimiento_actual,
  planActual: nombrePlan(f.planes),
});

function escaparPatron(valor: string): string {
  return valor.replace(/[\\%_]/g, "\\$&");
}

export async function buscarSocios(
  s: ClienteDatos,
  opciones: {
    q?: string;
    incluirInactivos?: boolean;
    limite?: number;
    filtro?: FiltroSocios;
    hoy?: FechaISO;
    orden?: OrdenSocios;
  } = {},
): Promise<Resultado<SocioResumen[]>> {
  const qvalid = esquemaBusqueda.safeParse({ q: opciones.q ?? "" });
  if (!qvalid.success) return fallo("validacion", { q: qvalid.error.issues[0]?.message ?? "Revisá la búsqueda." });
  if (opciones.filtro && opciones.filtro !== "todos" && !opciones.hoy) return fallo("validacion");

  let query = s.from("socios")
    .select("id,nombre_completo,telefono_whatsapp,documento,estado,fecha_vencimiento_actual,planes!socios_plan_actual_tenant_fkey(nombre)")
    .limit(opciones.limite ?? 50);
  if (!opciones.incluirInactivos) query = query.eq("estado", "activo");

  const q = limpiarBusqueda(qvalid.data.q);
  if (q) {
    const seguro = escaparPatron(q);
    const nombre = escaparPatron(sinAcentos(q));
    query = query.or(`nombre_busqueda.ilike.%${nombre}%,documento.ilike.${seguro}%`);
  }
  if (opciones.filtro && opciones.filtro !== "todos" && opciones.hoy) {
    if (opciones.filtro === "deben") query = query.lt("fecha_vencimiento_actual", opciones.hoy);
    if (opciones.filtro === "vencen_pronto") {
      const fin = new Date(`${opciones.hoy}T00:00:00.000Z`);
      fin.setUTCDate(fin.getUTCDate() + 7);
      query = query.gte("fecha_vencimiento_actual", opciones.hoy).lte("fecha_vencimiento_actual", fin.toISOString().slice(0, 10));
    }
    if (opciones.filtro === "al_dia") {
      const fin = new Date(`${opciones.hoy}T00:00:00.000Z`);
      fin.setUTCDate(fin.getUTCDate() + 7);
      query = query.gt("fecha_vencimiento_actual", fin.toISOString().slice(0, 10));
    }
    if (opciones.filtro === "sin_pago") query = query.is("fecha_vencimiento_actual", null);
  }
  if ((opciones.orden ?? "vencimiento") === "nombre") {
    query = query.order("nombre_completo").order("fecha_vencimiento_actual", { ascending: true, nullsFirst: false });
  } else {
    query = query.order("fecha_vencimiento_actual", { ascending: true, nullsFirst: false }).order("nombre_completo");
  }

  const { data, error } = await query;
  return error ? fallo(mapearError(error)) : exito((data ?? []).map((fila) => mapear(fila as unknown as Fila)));
}

export async function contarSocios(
  s: ClienteDatos,
  opciones: { hoy: FechaISO; incluirInactivos?: boolean },
): Promise<Resultado<ConteoSocios>> {
  let query = s.from("socios").select("fecha_vencimiento_actual");
  if (!opciones.incluirInactivos) query = query.eq("estado", "activo");
  const { data, error } = await query;
  if (error) return fallo(mapearError(error));

  const fin = new Date(`${opciones.hoy}T00:00:00.000Z`);
  fin.setUTCDate(fin.getUTCDate() + 7);
  const fechaFin = fin.toISOString().slice(0, 10);
  const conteos: ConteoSocios = { todos: 0, deben: 0, vencen_pronto: 0, al_dia: 0, sin_pago: 0 };
  for (const fila of data ?? []) {
    conteos.todos += 1;
    const fecha = fila.fecha_vencimiento_actual;
    if (fecha === null) conteos.sin_pago += 1;
    else if (fecha < opciones.hoy) conteos.deben += 1;
    else if (fecha <= fechaFin) conteos.vencen_pronto += 1;
    else conteos.al_dia += 1;
  }
  return exito(conteos);
}

export async function obtenerSocio(s: ClienteDatos, id: string): Promise<Resultado<SocioDetalle>> {
  if (!UUID.test(id)) return fallo("no_encontrado");
  const { data, error } = await s.from("socios")
    .select("id,nombre_completo,telefono_whatsapp,documento,estado,fecha_vencimiento_actual,planes!socios_plan_actual_tenant_fkey(nombre),pagos(id,paid_at,monto_bs,metodo,fecha_inicio,fecha_vencimiento,planes(nombre))")
    .eq("id", id)
    .maybeSingle();
  if (error) return fallo(mapearError(error));
  if (!data) return fallo("no_encontrado");
  const pagos = (data.pagos ?? [])
    .sort((a, b) => b.paid_at.localeCompare(a.paid_at))
    .slice(0, 20)
    .flatMap((p) => !p.planes || Array.isArray(p.planes) ? [] : [{
      id: p.id,
      paidAt: p.paid_at,
      montoBs: p.monto_bs,
      metodo: p.metodo,
      fechaInicio: p.fecha_inicio,
      fechaVencimiento: p.fecha_vencimiento,
      planNombre: p.planes.nombre,
    }]);
  return exito({ ...mapear(data as unknown as Fila), pagos });
}

async function guardar(s: ClienteDatos, entrada: unknown, id?: string, tenantId?: string): Promise<Resultado<{ id: string }>> {
  const p = esquemaSocio.safeParse(entrada);
  if (!p.success) return fallo("validacion", Object.fromEntries(p.error.issues.map((i) => [String(i.path[0] ?? "formulario"), i.message])));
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
