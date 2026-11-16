import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import type { IntegrationFixture } from "./ayudas";
import { createFixture } from "./ayudas";

let f: IntegrationFixture | undefined;
beforeAll(async () => { f = await createFixture(); });
afterAll(async () => { await f?.cleanup(); });
const fixture = (): IntegrationFixture => {
  if (!f) throw new Error("Fixture no preparado");
  return f;
};

describe("RLS base", () => {
  it("permite al dueño leer solo su tenant", async () => {
    const x = fixture();
    const own = await x.ownerA.from("tenants").select("id");
    expect(own.error).toBeNull();
    expect(own.data?.map((row) => row.id)).toEqual([x.tenantA]);
    const other = await x.ownerA.from("tenants").select("id").eq("id", x.tenantB);
    expect(other.data).toHaveLength(0);
  });

  it("permite al dueño leer solo sus membresías activas", async () => {
    const x = fixture();
    const rows = await x.ownerA.from("tenant_users").select("tenant_id");
    expect(rows.data).toHaveLength(2);
    expect(rows.data?.every((row) => row.tenant_id === x.tenantA)).toBe(true);
  });

  it("aísla también las lecturas del tenant B", async () => {
    const x = fixture();
    const rows = await x.ownerB.from("tenants").select("id");
    expect(rows.data?.map((row) => row.id)).toEqual([x.tenantB]);
  });

  it("permite al dueño actualizar el nombre de su tenant", async () => {
    const x = fixture();
    const result = await x.ownerA.from("tenants").update({ nombre: "T04 A actualizado" }).eq("id", x.tenantA).select("id");
    expect(result.error).toBeNull();
    expect(result.data).toHaveLength(1);
  });

  it("impide al dueño actualizar otro tenant", async () => {
    const x = fixture();
    const before = await x.admin.from("tenants").select("nombre").eq("id", x.tenantB).single();
    const result = await x.ownerA.from("tenants").update({ nombre: "intruso" }).eq("id", x.tenantB).select("id");
    expect(result.data).toHaveLength(0);
    const after = await x.admin.from("tenants").select("nombre").eq("id", x.tenantB).single();
    expect(after.data?.nombre).toBe(before.data?.nombre);
  });

  it("impide al dueño cambiar el estado de suscripción", async () => {
    const x = fixture();
    const result = await x.ownerA.from("tenants").update({ estado_suscripcion: "suspendido" }).eq("id", x.tenantA);
    expect(result.error).not.toBeNull();
    const admin = await x.admin.from("tenants").select("estado_suscripcion").eq("id", x.tenantA).single();
    expect(admin.data?.estado_suscripcion).toBe("piloto");
  });

  it("impide a recepción actualizar el tenant", async () => {
    const x = fixture();
    const result = await x.receptionA.from("tenants").update({ nombre: "sin permiso" }).eq("id", x.tenantA).select("id");
    expect(result.data).toHaveLength(0);
    const admin = await x.admin.from("tenants").select("nombre").eq("id", x.tenantA).single();
    expect(admin.data?.nombre).toBe("T04 A actualizado");
  });

  it("impide al dueño insertar un tenant", async () => {
    const x = fixture();
    const name = "T04 inserción no autorizada";
    const result = await x.ownerA.from("tenants").insert({ nombre: name, telefono_contacto: "700000099" });
    expect(result.error).not.toBeNull();
    const admin = await x.admin.from("tenants").select("id").eq("nombre", name);
    expect(admin.data).toHaveLength(0);
  });

  it("impide al dueño agregarse al tenant B", async () => {
    const x = fixture();
    const ownerId = x.userIds[0];
    if (!ownerId) throw new Error("Falta usuario dueño A");
    const result = await x.ownerA.from("tenant_users").insert({ tenant_id: x.tenantB, user_id: ownerId, rol: "dueno" });
    expect(result.error).not.toBeNull();
    const admin = await x.admin.from("tenant_users").select("id").eq("tenant_id", x.tenantB).eq("user_id", ownerId);
    expect(admin.data).toHaveLength(0);
  });

  it("impide a recepción elevar su rol a dueño", async () => {
    const x = fixture();
    const receptionId = x.userIds[1];
    if (!receptionId) throw new Error("Falta usuario recepción");
    const result = await x.receptionA.from("tenant_users").update({ rol: "dueno" }).eq("user_id", receptionId).select("id");
    expect(result.error || result.data?.length === 0).toBeTruthy();
    const admin = await x.admin.from("tenant_users").select("rol").eq("user_id", receptionId).eq("tenant_id", x.tenantA).single();
    expect(admin.data?.rol).toBe("recepcion");
  });

  it("impide al dueño borrar su tenant", async () => {
    const x = fixture();
    const result = await x.ownerA.from("tenants").delete().eq("id", x.tenantA).select("id");
    expect(result.error || result.data?.length === 0).toBeTruthy();
    const admin = await x.admin.from("tenants").select("id").eq("id", x.tenantA).maybeSingle();
    expect(admin.data?.id).toBe(x.tenantA);
  });

  it("rechaza sesiones anónimas en tenants", async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
    const anon = createClient(url, key);
    const result = await anon.from("tenants").select("id");
    expect(result.error || result.data?.length === 0).toBeTruthy();
  });

  it("rechaza sesiones anónimas en tenant_users", async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
    const anon = createClient(url, key);
    const result = await anon.from("tenant_users").select("id");
    expect(result.error || result.data?.length === 0).toBeTruthy();
  });

  it("rechaza roles fuera del conjunto permitido", async () => {
    const x = fixture();
    const result = await x.admin.from("tenant_users").insert({ tenant_id: x.tenantA, user_id: x.userIds[0] ?? "", rol: "profesor" });
    expect(result.error).not.toBeNull();
  });

  it("rechaza una membresía duplicada", async () => {
    const x = fixture();
    const result = await x.admin.from("tenant_users").insert({ tenant_id: x.tenantA, user_id: x.userIds[0] ?? "", rol: "dueno" });
    expect(result.error).not.toBeNull();
  });

  it("permite al dueño A leer la membresía de recepción de su tenant", async () => {
    const x = fixture();
    const result = await x.ownerA.from("tenant_users").select("user_id").eq("user_id", x.userIds[1] ?? "");
    expect(result.data).toHaveLength(1);
  });

  it("revoca acceso a recepción después de desactivar su membresía", async () => {
    const x = fixture();
    const receptionId = x.userIds[1];
    if (!receptionId) throw new Error("Falta usuario recepción");
    const result = await x.admin.from("tenant_users").update({ activo: false }).eq("user_id", receptionId);
    expect(result.error).toBeNull();
    const tenants = await x.receptionA.from("tenants").select("id");
    expect(tenants.data).toHaveLength(0);
  });
});
