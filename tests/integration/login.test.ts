import { afterAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { autenticar } from "@/lib/auth/autenticar";
import type { Database } from "@/lib/supabase/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !anonKey || !serviceKey) throw new Error("Faltan variables de Supabase para integración");
const admin = createClient<Database>(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

const email = `t06-${crypto.randomUUID()}@example.test`;
const password = `${crypto.randomUUID()}-T06`;
let userId = "";
let client: SupabaseClient<Database> | undefined;

afterAll(async () => {
  if (userId) await admin.auth.admin.deleteUser(userId);
});

describe("autenticar contra Supabase", () => {
  it("inicia sesión con la contraseña correcta", async () => {
    const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (created.error) throw created.error;
    userId = created.data.user.id;
    client = createClient<Database>(url, anonKey, { auth: { persistSession: false } });
    expect(await autenticar(client, { email, password })).toEqual({ ok: true, userId });
    await client.auth.signOut();
  });

  it("devuelve el mismo error para contraseña incorrecta y correo inexistente", async () => {
    const incorrecta = await autenticar(client!, { email, password: `${password}x` });
    const inexistente = await autenticar(client!, { email: `ausente-${crypto.randomUUID()}@example.test`, password });
    expect(incorrecta).toEqual({ ok: false, error: "credenciales" });
    expect(inexistente).toEqual(incorrecta);
  });

  it("rechaza correo mal formado sin llamar a Supabase", async () => {
    const invalido = { auth: { signInWithPassword: () => { throw new Error("No debe llamar a Supabase"); } } } as unknown as SupabaseClient;
    expect(await autenticar(invalido, { email: "correo-inválido", password })).toEqual({ ok: false, error: "validacion" });
  });

  it("no devuelve un usuario tras un intento fallido", async () => {
    await autenticar(client!, { email, password: `${password}x` });
    const { data } = await client!.auth.getUser();
    expect(data.user).toBeNull();
  });
});
