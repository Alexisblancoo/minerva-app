import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { FixtureAdversaria, UsuarioDePrueba } from "./ayudas-adversaria";
import { createFixture } from "./ayudas-adversaria";

let f: FixtureAdversaria | undefined;
beforeAll(async () => {
  f = await createFixture();
});
afterAll(async () => {
  await f?.cleanup();
});

const fixture = (): FixtureAdversaria => {
  if (!f) throw new Error("Fixture no preparado");
  return f;
};

type RespuestaCruda = { status: number; cuerpo: string };

async function pedir(
  x: FixtureAdversaria,
  metodo: "GET" | "POST",
  ruta: string,
  opciones: { token?: string; headers?: Record<string, string>; body?: unknown } = {},
): Promise<RespuestaCruda> {
  const headers: Record<string, string> = { apikey: x.anonKey, ...opciones.headers };
  if (opciones.token) headers.Authorization = `Bearer ${opciones.token}`;
  const respuesta = await fetch(`${x.url}${ruta}`, {
    method: metodo,
    headers: opciones.body === undefined ? headers : { ...headers, "Content-Type": "application/json" },
    body: opciones.body === undefined ? undefined : JSON.stringify(opciones.body),
  });
  return { status: respuesta.status, cuerpo: await respuesta.text() };
}

function codigoDeError(cuerpo: string): string | null {
  try {
    const parseado: unknown = JSON.parse(cuerpo);
    if (typeof parseado === "object" && parseado !== null && "code" in parseado && typeof parseado.code === "string") {
      return parseado.code;
    }
    return null;
  } catch {
    return null;
  }
}

function base64url(valor: string): string {
  return Buffer.from(valor, "utf8").toString("base64url");
}

function jwtInventado(sub: string): string {
  const cabecera = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const carga = base64url(
    JSON.stringify({
      sub,
      role: "authenticated",
      aud: "authenticated",
      exp: Math.floor(Date.now() / 1000) + 3600,
    }),
  );
  return `${cabecera}.${carga}.firma-invalida`;
}

type EscenarioDesactivado = { tenantId: string; usuario: UsuarioDePrueba; nombreVigente: string };

let desactivado: EscenarioDesactivado | undefined;

async function escenarioDesactivado(): Promise<EscenarioDesactivado> {
  if (desactivado) return desactivado;
  const x = fixture();
  const tenantId = await x.crearTenant("desactivado");
  const usuario = await x.crearUsuario(tenantId, "dueno");
  await x.agregarMembresia(tenantId, x.duenoA.userId, "recepcion");
  const nombreVigente = "T05 nombre vigente antes de desactivar";
  const accesoPrevio = await usuario.client.from("tenants").update({ nombre: nombreVigente }).eq("id", tenantId).select("id");
  if (accesoPrevio.error) throw accesoPrevio.error;
  if ((accesoPrevio.data ?? []).length !== 1) throw new Error("El dueño no pudo actualizar su tenant antes de la desactivación");
  const desactivacion = await x.admin.from("tenant_users").update({ activo: false }).eq("user_id", usuario.userId).eq("tenant_id", tenantId);
  if (desactivacion.error) throw desactivacion.error;
  desactivado = { tenantId, usuario, nombreVigente };
  return desactivado;
}

describe("RLS adversaria", () => {
  describe("esquema private", () => {
    it("no permite llamar por RPC las funciones del esquema private", async () => {
      const x = fixture();
      const token = await x.tokenDe(x.duenoA);

      const sinArgumentos = await pedir(x, "POST", "/rest/v1/rpc/tenant_ids_del_usuario", { token, body: {} });
      expect(sinArgumentos.status).toBeGreaterThanOrEqual(400);
      expect(codigoDeError(sinArgumentos.cuerpo)).toBe("PGRST202");
      expect(sinArgumentos.cuerpo).not.toContain(x.tenantA);
      expect(sinArgumentos.cuerpo).not.toContain(x.tenantB);

      const conArgumento = await pedir(x, "POST", "/rest/v1/rpc/rol_en_tenant", { token, body: { p_tenant_id: x.tenantB } });
      expect(conArgumento.status).toBeGreaterThanOrEqual(400);
      expect(codigoDeError(conArgumento.cuerpo)).toBe("PGRST202");
      expect(conArgumento.cuerpo).not.toContain(x.tenantB);
    });

    it("rechaza el esquema private con Accept-Profile y Content-Profile", async () => {
      const x = fixture();
      const token = await x.tokenDe(x.duenoA);

      const lecturaTenants = await pedir(x, "GET", "/rest/v1/tenants?select=id", {
        token,
        headers: { "Accept-Profile": "private" },
      });
      expect(lecturaTenants.status).toBeGreaterThanOrEqual(400);
      expect(codigoDeError(lecturaTenants.cuerpo)).toBe("PGRST106");
      expect(lecturaTenants.cuerpo).not.toContain(x.tenantA);

      const lecturaMembresias = await pedir(x, "GET", "/rest/v1/tenant_users?select=id", {
        token,
        headers: { "Accept-Profile": "private" },
      });
      expect(lecturaMembresias.status).toBeGreaterThanOrEqual(400);
      expect(codigoDeError(lecturaMembresias.cuerpo)).toBe("PGRST106");

      const escritura = await pedir(x, "POST", "/rest/v1/tenants", {
        token,
        headers: { "Content-Profile": "private" },
        body: { nombre: "T05 escritura en private", telefono_contacto: "70000101" },
      });
      expect(escritura.status).toBeGreaterThanOrEqual(400);
      expect(codigoDeError(escritura.cuerpo)).toBe("PGRST106");

      const intruso = await x.admin.from("tenants").select("id").eq("nombre", "T05 escritura en private");
      expect(intruso.error).toBeNull();
      expect(intruso.data).toHaveLength(0);
    });
  });

  describe("escrituras sobre tenants", () => {
    it("no deja que el dueño cambie el id de su tenant por el de otro gimnasio", async () => {
      const x = fixture();
      const antesA = await x.admin.from("tenants").select("id, nombre").eq("id", x.tenantA).single();
      const antesB = await x.admin.from("tenants").select("id, nombre").eq("id", x.tenantB).single();
      expect(antesA.error).toBeNull();
      expect(antesB.error).toBeNull();

      const intento = await x.duenoA.client.from("tenants").update({ id: x.tenantB }).eq("id", x.tenantA).select("id");
      expect(intento.error).not.toBeNull();

      const despuesA = await x.admin.from("tenants").select("id, nombre").eq("id", x.tenantA).single();
      const despuesB = await x.admin.from("tenants").select("id, nombre").eq("id", x.tenantB).single();
      expect(despuesA.data).toEqual(antesA.data);
      expect(despuesB.data).toEqual(antesB.data);
    });

    it("rechaza el nombre vacío de un tenant", async () => {
      const x = fixture();
      const antes = await x.admin.from("tenants").select("nombre").eq("id", x.tenantA).single();
      expect(antes.error).toBeNull();

      const intento = await x.duenoA.client.from("tenants").update({ nombre: "" }).eq("id", x.tenantA).select("id");
      expect(intento.error).not.toBeNull();
      expect(intento.error?.code).toBe("23514");

      const despues = await x.admin.from("tenants").select("nombre").eq("id", x.tenantA).single();
      expect(despues.data?.nombre).toBe(antes.data?.nombre);
      expect((despues.data?.nombre ?? "").length).toBeGreaterThan(0);
    });

    it("rechaza el upsert del dueño con el id de otro gimnasio", async () => {
      const x = fixture();
      const antesB = await x.admin.from("tenants").select("nombre, telefono_contacto").eq("id", x.tenantB).single();
      expect(antesB.error).toBeNull();

      const intento = await x.duenoA.client
        .from("tenants")
        .upsert({ id: x.tenantB, nombre: "T05 secuestrado", telefono_contacto: "79999999" })
        .select("id");
      expect(intento.error).not.toBeNull();

      const despuesB = await x.admin.from("tenants").select("nombre, telefono_contacto").eq("id", x.tenantB).single();
      expect(despuesB.data).toEqual(antesB.data);
    });

    it("no aplica cambios parciales si el payload mezcla columnas permitidas y prohibidas", async () => {
      const x = fixture();
      const antes = await x.admin.from("tenants").select("nombre, estado_suscripcion").eq("id", x.tenantA).single();
      expect(antes.error).toBeNull();

      const intento = await x.duenoA.client
        .from("tenants")
        .update({ nombre: "T05 mezcla parcial", estado_suscripcion: "suspendido" })
        .eq("id", x.tenantA)
        .select("id");
      expect(intento.error).not.toBeNull();

      const despues = await x.admin.from("tenants").select("nombre, estado_suscripcion").eq("id", x.tenantA).single();
      expect(despues.data).toEqual(antes.data);
    });

    it("limita una actualización con filtro .or al gimnasio propio", async () => {
      const x = fixture();
      const antesB = await x.admin.from("tenants").select("nombre, telefono_contacto").eq("id", x.tenantB).single();
      expect(antesB.error).toBeNull();

      const intento = await x.duenoA.client
        .from("tenants")
        .update({ telefono_contacto: "79999998" })
        .or(`id.eq.${x.tenantA},id.eq.${x.tenantB}`)
        .select("id");
      expect(intento.error).toBeNull();
      expect(intento.data).toEqual([{ id: x.tenantA }]);

      const despuesB = await x.admin.from("tenants").select("nombre, telefono_contacto").eq("id", x.tenantB).single();
      expect(despuesB.data).toEqual(antesB.data);
      const propio = await x.admin.from("tenants").select("telefono_contacto").eq("id", x.tenantA).single();
      expect(propio.data?.telefono_contacto).toBe("79999998");
    });
  });

  describe("lecturas cruzadas", () => {
    it("ignora filtros .or y .in que apuntan a otro gimnasio", async () => {
      const x = fixture();

      const desdeDueno = await x.duenoA.client
        .from("tenant_users")
        .select("tenant_id")
        .or(`tenant_id.eq.${x.tenantB},tenant_id.eq.${x.tenantA}`);
      expect(desdeDueno.error).toBeNull();
      expect(desdeDueno.data?.length ?? 0).toBeGreaterThan(0);
      expect((desdeDueno.data ?? []).every((fila) => fila.tenant_id === x.tenantA)).toBe(true);

      const desdeRecepcion = await x.recepcionA.client
        .from("tenant_users")
        .select("tenant_id")
        .in("tenant_id", [x.tenantA, x.tenantB]);
      expect(desdeRecepcion.error).toBeNull();
      expect((desdeRecepcion.data ?? []).map((fila) => fila.tenant_id)).toEqual([x.tenantA]);
    });

    it("cuenta solo las filas visibles para recepción", async () => {
      const x = fixture();

      const membresias = await x.recepcionA.client.from("tenant_users").select("*", { count: "exact", head: true });
      expect(membresias.error).toBeNull();
      expect(membresias.count).toBe(1);

      const gimnasios = await x.recepcionA.client.from("tenants").select("*", { count: "exact", head: true });
      expect(gimnasios.error).toBeNull();
      expect(gimnasios.count).toBe(1);
    });

    it("recepción no puede leer el estado de suscripción de otro gimnasio por ninguna vía", async () => {
      const x = fixture();
      const token = await x.tokenDe(x.recepcionA);

      const directo = await x.recepcionA.client.from("tenants").select("estado_suscripcion").eq("id", x.tenantB);
      expect(directo.error).toBeNull();
      expect(directo.data).toHaveLength(0);

      const todos = await x.recepcionA.client.from("tenants").select("estado_suscripcion");
      expect(todos.error).toBeNull();
      expect(todos.data).toHaveLength(1);

      const incrustado = await x.recepcionA.client.from("tenant_users").select("tenant_id, tenants(estado_suscripcion)");
      expect(incrustado.error).toBeNull();
      expect((incrustado.data ?? []).every((fila) => fila.tenant_id === x.tenantA)).toBe(true);

      const porRest = await pedir(x, "GET", `/rest/v1/tenants?select=estado_suscripcion&id=eq.${x.tenantB}`, { token });
      expect(porRest.status).toBe(200);
      expect(porRest.cuerpo.trim()).toBe("[]");
    });
  });

  describe("sesiones", () => {
    it("rechaza un JWT con firma inválida en Authorization", async () => {
      const x = fixture();
      const forjado = jwtInventado(x.duenoA.userId);

      const conTokenFalso = createClient<Database>(x.url, x.anonKey, {
        auth: { persistSession: false },
        global: { headers: { Authorization: `Bearer ${forjado}` } },
      });
      const tenants = await conTokenFalso.from("tenants").select("id");
      expect(tenants.error !== null || (tenants.data ?? []).length === 0).toBe(true);
      const membresias = await conTokenFalso.from("tenant_users").select("id");
      expect(membresias.error !== null || (membresias.data ?? []).length === 0).toBe(true);

      const crudoTenants = await pedir(x, "GET", "/rest/v1/tenants?select=id", { token: forjado });
      expect(crudoTenants.status).toBe(401);
      expect(crudoTenants.cuerpo).not.toContain(x.tenantA);

      const crudoMembresias = await pedir(x, "GET", "/rest/v1/tenant_users?select=id", { token: forjado });
      expect(crudoMembresias.status).toBe(401);
      expect(crudoMembresias.cuerpo).not.toContain(x.tenantA);
    });

    it("no expone datos de un usuario borrado que conserva un token vigente", async () => {
      const x = fixture();
      const usuario = await x.crearUsuario(x.tenantA, "recepcion");
      const token = await x.tokenDe(usuario);

      const antes = await pedir(x, "GET", "/rest/v1/tenants?select=id", { token });
      expect(antes.status).toBe(200);

      await x.borrarUsuario(usuario.userId);

      const tenants = await pedir(x, "GET", "/rest/v1/tenants?select=id", { token });
      expect(tenants.status === 401 || tenants.cuerpo.trim() === "[]").toBe(true);
      expect(tenants.cuerpo).not.toContain(x.tenantA);

      const membresias = await pedir(x, "GET", "/rest/v1/tenant_users?select=id", { token });
      expect(membresias.status === 401 || membresias.cuerpo.trim() === "[]").toBe(true);
      expect(membresias.cuerpo).not.toContain(x.tenantA);
    });
  });

  describe("membresías", () => {
    it("aísla a un usuario con membresía en dos gimnasios", async () => {
      const x = fixture();
      const usuario = await x.crearUsuario(x.tenantA, "dueno");
      await x.agregarMembresia(x.tenantB, usuario.userId, "recepcion");

      const visibles = await usuario.client.from("tenants").select("id");
      expect(visibles.error).toBeNull();
      expect((visibles.data ?? []).map((fila) => fila.id).sort()).toEqual([x.tenantA, x.tenantB].sort());

      const antesB = await x.admin.from("tenants").select("nombre").eq("id", x.tenantB).single();
      expect(antesB.error).toBeNull();

      const propio = await usuario.client
        .from("tenants")
        .update({ nombre: "T05 gimnasio propio" })
        .eq("id", x.tenantA)
        .select("id");
      expect(propio.error).toBeNull();
      expect(propio.data).toEqual([{ id: x.tenantA }]);

      const ajeno = await usuario.client
        .from("tenants")
        .update({ nombre: "T05 gimnasio ajeno" })
        .eq("id", x.tenantB)
        .select("id");
      expect(ajeno.data).toHaveLength(0);

      const despuesB = await x.admin.from("tenants").select("nombre").eq("id", x.tenantB).single();
      expect(despuesB.data?.nombre).toBe(antesB.data?.nombre);
    });

    it("un dueño desactivado ya no puede actualizar su tenant", async () => {
      const e = await escenarioDesactivado();
      const x = fixture();

      const intento = await e.usuario.client
        .from("tenants")
        .update({ nombre: "T05 escritura tras desactivar" })
        .eq("id", e.tenantId)
        .select("id");
      expect(intento.data).toHaveLength(0);

      const fila = await x.admin.from("tenants").select("nombre").eq("id", e.tenantId).single();
      expect(fila.data?.nombre).toBe(e.nombreVigente);

      const visibles = await e.usuario.client.from("tenants").select("id");
      expect(visibles.error).toBeNull();
      expect(visibles.data).toHaveLength(0);
    });

    it("un dueño desactivado no debería ver las membresías de su tenant", async () => {
      const e = await escenarioDesactivado();

      const membresias = await e.usuario.client.from("tenant_users").select("user_id, tenant_id, activo");
      expect(membresias.error).toBeNull();
      expect((membresias.data ?? []).every((fila) => fila.user_id === e.usuario.userId)).toBe(true);
      expect(
        membresias.data ?? [],
        "El dueño desactivado no debería ver ninguna fila de tenant_users de su tenant",
      ).toHaveLength(0);
    });

    it("impide al dueño escribir en tenant_users", async () => {
      const x = fixture();
      const antes = await x.admin
        .from("tenant_users")
        .select("id, activo")
        .eq("tenant_id", x.tenantA)
        .eq("user_id", x.duenoA.userId)
        .single();
      expect(antes.error).toBeNull();

      const cambio = await x.duenoA.client
        .from("tenant_users")
        .update({ activo: false })
        .eq("tenant_id", x.tenantA)
        .select("id");
      expect(cambio.error).not.toBeNull();

      const borrado = await x.duenoA.client.from("tenant_users").delete().eq("tenant_id", x.tenantA).select("id");
      expect(borrado.error).not.toBeNull();

      const despues = await x.admin
        .from("tenant_users")
        .select("id, activo")
        .eq("tenant_id", x.tenantA)
        .eq("user_id", x.duenoA.userId)
        .single();
      expect(despues.data).toEqual(antes.data);
    });
  });
});
