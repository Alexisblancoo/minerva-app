import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

export type Rol = "dueno" | "recepcion";

export type UsuarioDePrueba = {
  userId: string;
  email: string;
  password: string;
  client: SupabaseClient<Database>;
};

export type FixtureAdversaria = {
  url: string;
  anonKey: string;
  admin: SupabaseClient<Database>;
  tenantA: string;
  tenantB: string;
  duenoA: UsuarioDePrueba;
  recepcionA: UsuarioDePrueba;
  crearTenant: (etiqueta: string) => Promise<string>;
  crearUsuario: (tenantId: string, rol: Rol) => Promise<UsuarioDePrueba>;
  agregarMembresia: (tenantId: string, userId: string, rol: Rol) => Promise<void>;
  borrarUsuario: (userId: string) => Promise<void>;
  tokenDe: (usuario: UsuarioDePrueba) => Promise<string>;
  cleanup: () => Promise<void>;
};

/**
 * Fixture propio de la revisión adversaria. Crea dos gimnasios y dos usuarios
 * en el gimnasio A, y expone utilidades para crear escenarios aislados por
 * prueba. Todos los correos usan el prefijo t05- y todos los tenants se
 * rastrean para borrarlos en cleanup.
 */
export async function createFixture(): Promise<FixtureAdversaria> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) throw new Error("Faltan variables de Supabase para integración");

  const admin = createClient<Database>(url, serviceKey, { auth: { persistSession: false } });
  const tenantIds: string[] = [];
  const userIds: string[] = [];

  const crearTenant = async (etiqueta: string): Promise<string> => {
    const resultado = await admin
      .from("tenants")
      .insert({
        nombre: `T05 ${etiqueta} ${crypto.randomUUID().slice(0, 8)}`,
        telefono_contacto: "70000100",
      })
      .select("id")
      .single();
    if (resultado.error) throw resultado.error;
    tenantIds.push(resultado.data.id);
    return resultado.data.id;
  };

  const iniciarSesion = async (email: string, password: string): Promise<SupabaseClient<Database>> => {
    const client = createClient<Database>(url, anonKey, { auth: { persistSession: false } });
    const login = await client.auth.signInWithPassword({ email, password });
    if (login.error) throw login.error;
    return client;
  };

  const crearUsuario = async (tenantId: string, rol: Rol): Promise<UsuarioDePrueba> => {
    const email = `t05-${crypto.randomUUID()}@example.test`;
    const password = `${crypto.randomUUID()}!Aa9`;
    const creado = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (creado.error) throw creado.error;
    userIds.push(creado.data.user.id);
    const membresia = await admin.from("tenant_users").insert({
      tenant_id: tenantId,
      user_id: creado.data.user.id,
      rol,
    });
    if (membresia.error) throw membresia.error;
    const client = await iniciarSesion(email, password);
    return { userId: creado.data.user.id, email, password, client };
  };

  const agregarMembresia = async (tenantId: string, userId: string, rol: Rol): Promise<void> => {
    const resultado = await admin.from("tenant_users").insert({ tenant_id: tenantId, user_id: userId, rol });
    if (resultado.error) throw resultado.error;
  };

  const borrarUsuario = async (userId: string): Promise<void> => {
    const resultado = await admin.auth.admin.deleteUser(userId);
    if (resultado.error && !/not found/i.test(resultado.error.message)) throw resultado.error;
  };

  const tokenDe = async (usuario: UsuarioDePrueba): Promise<string> => {
    const { data, error } = await usuario.client.auth.getSession();
    if (error) throw error;
    const token = data.session?.access_token;
    if (!token) throw new Error("El usuario de prueba no tiene una sesión activa");
    return token;
  };

  const cleanup = async (): Promise<void> => {
    const fallos: string[] = [];
    for (const id of userIds) {
      const borrado = await admin.auth.admin.deleteUser(id);
      if (borrado.error && !/not found/i.test(borrado.error.message)) {
        fallos.push(`No se pudo borrar un usuario de prueba: ${borrado.error.message}`);
      }
    }
    if (tenantIds.length > 0) {
      const borrado = await admin.from("tenants").delete().in("id", tenantIds);
      if (borrado.error) fallos.push(`No se pudieron borrar los tenants de prueba: ${borrado.error.message}`);
      const restantes = await admin.from("tenants").select("id").in("id", tenantIds);
      if (restantes.error) {
        fallos.push(`No se pudo verificar los tenants de prueba: ${restantes.error.message}`);
      } else if ((restantes.data ?? []).length > 0) {
        fallos.push(`Quedaron ${restantes.data?.length ?? 0} tenants de prueba sin borrar`);
      }
    }
    for (const id of userIds) {
      const restante = await admin.auth.admin.getUserById(id);
      if (!restante.error && restante.data.user) fallos.push("Quedó un usuario de prueba sin borrar");
    }
    if (fallos.length > 0) throw new Error(`Limpieza incompleta: ${fallos.join(" | ")}`);
  };

  try {
    const tenantA = await crearTenant("A");
    const tenantB = await crearTenant("B");
    const duenoA = await crearUsuario(tenantA, "dueno");
    const recepcionA = await crearUsuario(tenantA, "recepcion");
    return {
      url,
      anonKey,
      admin,
      tenantA,
      tenantB,
      duenoA,
      recepcionA,
      crearTenant,
      crearUsuario,
      agregarMembresia,
      borrarUsuario,
      tokenDe,
      cleanup,
    };
  } catch (error) {
    try {
      await cleanup();
    } catch {
      // El error original de la preparación es el que debe verse.
    }
    throw error;
  }
}
