import { afterAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { cargarContexto } from "@/lib/auth/contexto-datos";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !anonKey || !serviceKey) throw new Error("Faltan variables de Supabase para integración");
const admin = createClient<Database>(url, serviceKey, { auth: { persistSession: false } });
const clientes: SupabaseClient<Database, "public">[] = [];
const usuarios: string[] = [];
const tenants: string[] = [];

async function tenant(nombre: string): Promise<string> {
  const result = await admin.from("tenants").insert({ nombre, telefono_contacto: `7${Math.floor(Math.random() * 1_000_000_000).toString().padStart(9, "0")}` }).select("id").single();
  if (result.error) throw result.error;
  tenants.push(result.data.id);
  return result.data.id;
}

async function usuario(rol: "dueno" | "recepcion", tenantId?: string): Promise<SupabaseClient<Database>> {
  const email = `t07-${crypto.randomUUID()}@example.test`;
  const password = `${crypto.randomUUID()}!Aa9`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  usuarios.push(created.data.user.id);
  if (tenantId) {
    const relation = await admin.from("tenant_users").insert({ tenant_id: tenantId, user_id: created.data.user.id, rol });
    if (relation.error) throw relation.error;
  }
  const client = createClient<Database, "public">(url!, anonKey!, { auth: { persistSession: false } });
  clientes.push(client);
  const login = await client.auth.signInWithPassword({ email, password });
  if (login.error) throw login.error;
  return client;
}

describe("cargarContexto", () => {
  afterAll(async () => {
    await Promise.all(usuarios.map((id) => admin.auth.admin.deleteUser(id)));
    if (tenants.length) await admin.from("tenants").delete().in("id", tenants);
    await Promise.all(clientes.map((client) => client.auth.signOut()));
  });

  it("devuelve null sin sesión", async () => {
    const client = createClient<Database, "public">(url!, anonKey!, { auth: { persistSession: false } });
    expect(await cargarContexto(client)).toBeNull();
  });

  it("resuelve dueño, recepción, membresía desactivada y usuario sin membresía", async () => {
    const a = await tenant("T07 Gimnasio A");
    const owner = await usuario("dueno", a);
    expect(await cargarContexto(owner)).toMatchObject({ tenantId: a, tenantNombre: "T07 Gimnasio A", rol: "dueno" });
    const reception = await usuario("recepcion", a);
    expect(await cargarContexto(reception)).toMatchObject({ tenantId: a, rol: "recepcion" });
    const inactive = await usuario("dueno", a);
    const authUser = await inactive.auth.getUser();
    if (!authUser.data.user) throw new Error("No se autenticó el usuario de prueba");
    const disabled = await admin.from("tenant_users").update({ activo: false }).eq("tenant_id", a).eq("user_id", authUser.data.user.id);
    if (disabled.error) throw disabled.error;
    expect(await cargarContexto(inactive)).toBe("sin-membresia");
    const noMembership = await usuario("dueno");
    expect(await cargarContexto(noMembership)).toBe("sin-membresia");
  });

  it("elige la primera membresía creada, aunque su rol sea recepción", async () => {
    const a = await tenant("T07 Gimnasio primero");
    const b = await tenant("T07 Gimnasio segundo");
    const email = `t07-${crypto.randomUUID()}@example.test`;
    const password = `${crypto.randomUUID()}!Aa9`;
    const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (created.error) throw created.error;
    usuarios.push(created.data.user.id);
    const first = await admin.from("tenant_users").insert({ tenant_id: a, user_id: created.data.user.id, rol: "recepcion" });
    if (first.error) throw first.error;
    await new Promise((resolve) => setTimeout(resolve, 25));
    const second = await admin.from("tenant_users").insert({ tenant_id: b, user_id: created.data.user.id, rol: "dueno" });
    if (second.error) throw second.error;
    const client = createClient<Database, "public">(url!, anonKey!, { auth: { persistSession: false } });
    clientes.push(client);
    const login = await client.auth.signInWithPassword({ email, password });
    if (login.error) throw login.error;
    expect(await cargarContexto(client)).toMatchObject({ tenantId: a, tenantNombre: "T07 Gimnasio primero", rol: "recepcion" });
  });
});
