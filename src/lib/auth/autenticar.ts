import type { SupabaseClient } from "@supabase/supabase-js";
import { credencialesSchema } from "@/lib/auth/esquemas";

export type ResultadoLogin =
  | { ok: true; userId: string }
  | { ok: false; error: "validacion" | "credenciales" | "servicio" };

export async function autenticar(supabase: SupabaseClient, entrada: unknown): Promise<ResultadoLogin> {
  const credenciales = credencialesSchema.safeParse(entrada);
  if (!credenciales.success) return { ok: false, error: "validacion" };
  try {
    const { data, error } = await supabase.auth.signInWithPassword(credenciales.data);
    if (error) {
      return error.code === "invalid_credentials" || error.message === "Invalid login credentials"
        ? { ok: false, error: "credenciales" }
        : { ok: false, error: "servicio" };
    }
    return data.user ? { ok: true, userId: data.user.id } : { ok: false, error: "servicio" };
  } catch {
    return { ok: false, error: "servicio" };
  }
}
