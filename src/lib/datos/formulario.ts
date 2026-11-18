import type { Resultado } from "./resultado";

export type EstadoFormulario = { error: string | null; campos: Partial<Record<string, string>> };
export const estadoFormularioInicial: EstadoFormulario = { error: null, campos: {} };

export function aEstadoFormulario(r: Resultado<unknown>): EstadoFormulario {
  if (r.ok) return estadoFormularioInicial;
  const mensajes = {
    validacion: "Revisá los datos marcados.", permiso: "No tenés permiso para hacer esto.",
    no_encontrado: "No lo encontramos.", duplicado: "Ya existe.", servicio: "No pudimos guardar. Probá de nuevo.",
  } as const;
  return { error: mensajes[r.error], campos: r.campos ?? {} };
}
