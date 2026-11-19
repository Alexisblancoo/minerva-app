import { exito, fallo, mapearError, type ClienteDatos } from "@/lib/datos/comun";
import type { Resultado } from "@/lib/datos/resultado";
import { describirEstado, type TonoEstado } from "@/lib/socios/estado";
import type { FechaISO } from "@/lib/vigencia";

export type ResumenPanel = {
  hoy: string;
  ingresosMesBs: number;
  pagosMes: number;
  ingresosMesAnteriorBs: number;
  sociosActivos: number;
  vencidos: number;
  vencenSemana: number;
};
export type SocioAlerta = {
  id: string;
  nombreCompleto: string;
  telefono: string;
  fechaVencimiento: string;
  etiqueta: string;
  detalle: string;
  tono: TonoEstado;
};

type FilaResumen = {
  hoy: string;
  ingresos_mes_bs: number;
  pagos_mes: number;
  ingresos_mes_anterior_bs: number;
  socios_activos: number;
  vencidos: number;
  vencen_semana: number;
};
type FilaAlerta = {
  id: string;
  nombre_completo: string;
  telefono_whatsapp: string;
  fecha_vencimiento_actual: string;
};

function mapearResumen(fila: FilaResumen): ResumenPanel {
  return {
    hoy: fila.hoy,
    ingresosMesBs: Number(fila.ingresos_mes_bs),
    pagosMes: fila.pagos_mes,
    ingresosMesAnteriorBs: Number(fila.ingresos_mes_anterior_bs),
    sociosActivos: fila.socios_activos,
    vencidos: fila.vencidos,
    vencenSemana: fila.vencen_semana,
  };
}

export async function obtenerResumen(s: ClienteDatos, tenantId: string): Promise<Resultado<ResumenPanel>> {
  const { data, error } = await s.rpc("resumen_panel", { p_tenant_id: tenantId });
  if (error) {
    if (error.code === "42501" || error.message.includes("permiso")) return fallo("permiso");
    return fallo(mapearError(error));
  }
  const fila = data?.[0];
  return fila ? exito(mapearResumen(fila as FilaResumen)) : fallo("servicio");
}

async function listarAlertas(
  s: ClienteDatos,
  opciones: { hoy: FechaISO; limite?: number; vencimiento: "vencido" | "proximo"; dias?: number },
): Promise<Resultado<SocioAlerta[]>> {
  let query = s.from("socios")
    .select("id,nombre_completo,telefono_whatsapp,fecha_vencimiento_actual")
    .eq("estado", "activo");
  if (opciones.vencimiento === "vencido") {
    query = query.lt("fecha_vencimiento_actual", opciones.hoy)
      .order("fecha_vencimiento_actual", { ascending: false });
  } else {
    const fin = new Date(`${opciones.hoy}T00:00:00.000Z`);
    fin.setUTCDate(fin.getUTCDate() + (opciones.dias ?? 7));
    query = query.gte("fecha_vencimiento_actual", opciones.hoy)
      .lte("fecha_vencimiento_actual", fin.toISOString().slice(0, 10))
      .order("fecha_vencimiento_actual", { ascending: true });
  }
  if (opciones.limite !== undefined) query = query.limit(opciones.limite);
  const { data, error } = await query;
  if (error) return fallo(mapearError(error));
  const alertas = ((data ?? []) as FilaAlerta[]).map((fila) => ({
    id: fila.id,
    nombreCompleto: fila.nombre_completo,
    telefono: fila.telefono_whatsapp,
    fechaVencimiento: fila.fecha_vencimiento_actual,
    ...describirEstado(opciones.hoy, fila.fecha_vencimiento_actual),
  }));
  return exito(alertas);
}

export function listarVencidos(
  s: ClienteDatos,
  opciones: { hoy: FechaISO; limite?: number },
): Promise<Resultado<SocioAlerta[]>> {
  return listarAlertas(s, { ...opciones, limite: opciones.limite ?? 30, vencimiento: "vencido" });
}

export function listarPorVencer(
  s: ClienteDatos,
  opciones: { hoy: FechaISO; dias?: number },
): Promise<Resultado<SocioAlerta[]>> {
  return listarAlertas(s, { ...opciones, vencimiento: "proximo" });
}
