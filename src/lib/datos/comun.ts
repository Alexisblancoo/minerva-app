import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { ErrorDatos, Resultado } from "./resultado";

export type ClienteDatos = SupabaseClient<Database>;
export const exito = <T>(datos: T): Resultado<T> => ({ ok: true, datos });
export const fallo = <T>(error: ErrorDatos, campos?: Partial<Record<string, string>>): Resultado<T> => ({ ok: false, error, ...(campos ? { campos } : {}) });
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function errorEs(error: { code?: string; message?: string } | null, texto: string): boolean {
  return !!error && (error.code === "23505" && texto === "duplicado" || error.code === "42501");
}
export function mapearError(error: { code?: string } | null): ErrorDatos {
  if (error?.code === "42501") return "permiso";
  if (error?.code === "23505") return "duplicado";
  return "servicio";
}
