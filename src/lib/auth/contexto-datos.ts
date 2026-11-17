import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { elegirMembresia, type Membresia, type Rol } from "@/lib/auth/permisos";

export type ContextoTenant = {
  usuario: { id: string; email: string };
  tenantId: string;
  tenantNombre: string;
  rol: Rol;
};

export async function cargarContexto(supabase: SupabaseClient<Database>): Promise<ContextoTenant | null | "sin-membresia"> {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user?.email) return null;

  const { data, error } = await supabase.from("tenant_users")
    .select("tenant_id, rol, created_at, tenants(nombre)")
    .eq("user_id", auth.user.id)
    .eq("activo", true);
  if (error) throw error;

  const membresias: Membresia[] = (data ?? []).flatMap((fila) => {
    const rol = fila.rol;
    const tenant = fila.tenants;
    if ((rol !== "dueno" && rol !== "recepcion") || !tenant || Array.isArray(tenant)) return [];
    return [{ tenantId: fila.tenant_id, tenantNombre: tenant.nombre, rol, creadaEn: fila.created_at }];
  });
  const membresia = elegirMembresia(membresias);
  if (!membresia) return "sin-membresia";
  return {
    usuario: { id: auth.user.id, email: auth.user.email },
    tenantId: membresia.tenantId,
    tenantNombre: membresia.tenantNombre,
    rol: membresia.rol,
  };
}
