import { afterAll, describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { altaGimnasio, buscarUsuarioPorCorreo } from "../../scripts/admin/alta-gimnasio.ts";
import type { Database } from "../../src/lib/supabase/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const admin = createClient<Database>(url, serviceKey, { auth: { persistSession: false } });
const prefijoCorreo = "t08-";
const tenantsCreados: string[] = [];
const usuariosCreados: string[] = [];
const correoUnico = (): string => `${prefijoCorreo}${crypto.randomUUID()}@example.test`;

afterAll(async () => {
  const ids = new Set(usuariosCreados);
  for (let page = 1; ; page += 1) {
    const listed = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (listed.error) throw listed.error;
    for (const user of listed.data.users) {
      if (user.email?.toLowerCase().startsWith(prefijoCorreo) && user.email.endsWith("@example.test")) ids.add(user.id);
    }
    if (listed.data.users.length < 1000) break;
  }
  const deletedUsers = await Promise.all([...ids].map((id) => admin.auth.admin.deleteUser(id)));
  const deleteError = deletedUsers.find((result) => result.error)?.error;
  if (deleteError) throw deleteError;
  if (tenantsCreados.length) {
    const deletedTenants = await admin.from("tenants").delete().in("id", tenantsCreados);
    if (deletedTenants.error) throw deletedTenants.error;
  }
});

describe("alta de gimnasios", () => {
  it("crea dueño, dos recepciones y sus membresías", async () => {
    const emails = [correoUnico(), correoUnico(), correoUnico()];
    const result = await altaGimnasio(admin, { nombre: "T08 alta completa", telefono: "+59170000001", dueno: emails[0] ?? "", recepcion: emails.slice(1) });
    tenantsCreados.push(result.tenantId);
    expect(result.cuentas).toHaveLength(3);
    const tenant = await admin.from("tenants").select("estado_suscripcion").eq("id", result.tenantId).single();
    expect(tenant.data?.estado_suscripcion).toBe("piloto");
    const rows = await admin.from("tenant_users").select("rol,user_id").eq("tenant_id", result.tenantId);
    expect(rows.data?.map((row) => row.rol).sort()).toEqual(["dueno", "recepcion", "recepcion"]);
    for (const email of emails) {
      const identity = await buscarUsuarioPorCorreo(admin, email);
      if (identity) usuariosCreados.push(identity.id);
    }
  });

  it("permite iniciar sesión al dueño y solo ver su tenant", async () => {
    const email = correoUnico();
    const result = await altaGimnasio(admin, { nombre: "T08 acceso dueño", telefono: "+59170000002", dueno: email, recepcion: [] });
    tenantsCreados.push(result.tenantId);
    const cuenta = result.cuentas[0];
    expect(cuenta).toBeDefined();
    const identity = await buscarUsuarioPorCorreo(admin, email);
    if (identity) usuariosCreados.push(identity.id);
    const cliente = createClient<Database>(url, anonKey, { auth: { persistSession: false } });
    const login = await cliente.auth.signInWithPassword({ email, password: cuenta?.passwordTemporal ?? "" });
    expect(login.error).toBeNull();
    const visibles = await cliente.from("tenants").select("id");
    expect(visibles.data?.map((row) => row.id)).toEqual([result.tenantId]);
  });

  it("revierte todo si una recepción ya existe y conserva la cuenta preexistente", async () => {
    const existenteEmail = correoUnico();
    const existente = await admin.auth.admin.createUser({ email: existenteEmail, password: "UnaClaveTemporalSegura7!", email_confirm: true });
    if (existente.error) throw existente.error;
    usuariosCreados.push(existente.data.user.id);
    const nuevos = [correoUnico(), correoUnico()];
    const nombre = `T08 rollback ${crypto.randomUUID()}`;
    await expect(altaGimnasio(admin, { nombre, telefono: "+59170000003", dueno: nuevos[0] ?? "", recepcion: [nuevos[1] ?? "", existenteEmail] })).rejects.toThrow(existenteEmail);
    const tenant = await admin.from("tenants").select("id").eq("nombre", nombre);
    expect(tenant.data).toHaveLength(0);
    expect((await buscarUsuarioPorCorreo(admin, existenteEmail))?.id).toBe(existente.data.user.id);
    for (const email of nuevos) expect(await buscarUsuarioPorCorreo(admin, email)).toBeNull();
  });

  it("rechaza teléfono incorrecto, correos repetidos y seis recepciones", async () => {
    const email = correoUnico();
    const base = { nombre: "T08 inválido", telefono: "+59170000004", dueno: email, recepcion: [] as string[] };
    await expect(altaGimnasio(admin, { ...base, telefono: "70000000" })).rejects.toThrow();
    await expect(altaGimnasio(admin, { ...base, recepcion: [email] })).rejects.toThrow();
    await expect(altaGimnasio(admin, { ...base, recepcion: Array.from({ length: 6 }, correoUnico) })).rejects.toThrow();
    expect((await admin.from("tenants").select("id").eq("nombre", base.nombre)).data).toHaveLength(0);
  });

  it("genera una contraseña de al menos 16 caracteres distinta por cuenta", async () => {
    const result = await altaGimnasio(admin, { nombre: "T08 claves", telefono: "+59170000005", dueno: correoUnico(), recepcion: [correoUnico()] });
    tenantsCreados.push(result.tenantId);
    for (const cuenta of result.cuentas) {
      const identity = await buscarUsuarioPorCorreo(admin, cuenta.email);
      if (identity) usuariosCreados.push(identity.id);
    }
    expect(result.cuentas.every((cuenta) => cuenta.passwordTemporal.length >= 16)).toBe(true);
    expect(new Set(result.cuentas.map((cuenta) => cuenta.passwordTemporal)).size).toBe(result.cuentas.length);
  });
});
