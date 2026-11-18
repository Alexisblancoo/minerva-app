import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

export type IntegrationFixture = {
  admin: SupabaseClient<Database>;
  tenantA: string;
  tenantB: string;
  ownerA: SupabaseClient<Database>;
  receptionA: SupabaseClient<Database>;
  ownerB: SupabaseClient<Database>;
  receptionB: SupabaseClient<Database>;
  userIds: string[];
  cleanup: () => Promise<void>;
};

export async function createFixture(): Promise<IntegrationFixture> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) throw new Error("Faltan variables de Supabase para integración");
  const admin = createClient<Database>(url, serviceKey, { auth: { persistSession: false } });
  const tenantIds: string[] = [];
  const userIds: string[] = [];
  const clients: SupabaseClient<Database>[] = [];
  try {
    for (const suffix of ["A", "B"]) {
      const result = await admin.from("tenants").insert({ nombre: `T04 ${suffix}`, telefono_contacto: `7000000${suffix === "A" ? "1" : "2"}` }).select("id").single();
      if (result.error) throw result.error;
      tenantIds.push(result.data.id);
    }
    const roles = ["dueno", "recepcion", "dueno", "recepcion"] as const;
    for (const [index, rol] of roles.entries()) {
      const email = `t04-${crypto.randomUUID()}@example.test`;
      const password = `${crypto.randomUUID()}!Aa9`;
      const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
      if (created.error) throw created.error;
      userIds.push(created.data.user.id);
      const tenantId = tenantIds[index < 2 ? 0 : 1];
      if (!tenantId) throw new Error("No se creó el tenant esperado");
      const membership = await admin.from("tenant_users").insert({ tenant_id: tenantId, user_id: created.data.user.id, rol });
      if (membership.error) throw membership.error;
      const client = createClient<Database>(url, anonKey, { auth: { persistSession: false } });
      const login = await client.auth.signInWithPassword({ email, password });
      if (login.error) throw login.error;
      clients.push(client);
    }
  } catch (error) {
    await Promise.all(userIds.map((id) => admin.auth.admin.deleteUser(id)));
    await admin.from("tenants").delete().in("id", tenantIds);
    throw error;
  }
  return {
    admin,
    tenantA: tenantIds[0] ?? "",
    tenantB: tenantIds[1] ?? "",
    ownerA: clients[0]!,
    receptionA: clients[1]!,
    ownerB: clients[2]!,
    receptionB: clients[3]!,
    userIds,
    // Primero los gimnasios: el borrado en cascada se lleva los pagos, que
    // apuntan al usuario que los registró y, si no, impiden borrarlo.
    cleanup: async () => {
      const tenants = await admin.from("tenants").delete().in("id", tenantIds);
      if (tenants.error) throw tenants.error;
      const borrados = await Promise.all(userIds.map((id) => admin.auth.admin.deleteUser(id)));
      const fallo = borrados.find((r) => r.error);
      if (fallo?.error) throw fallo.error;
    },
  };
}
