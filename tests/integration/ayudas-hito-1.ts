import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { altaGimnasio, buscarUsuarioPorCorreo, type CuentaAlta } from "../../scripts/admin/alta-gimnasio.ts";
import type { Database } from "@/lib/supabase/database.types";

export type RolHito = "dueno" | "recepcion";

export type UsuarioHito = {
  rol: RolHito;
  email: string;
  userId: string;
  tenantId: string;
  client: SupabaseClient<Database>;
  /** Header Cookie listo para enviar al servidor de Next. */
  cookieHeader: string;
};

export type FixtureHito1 = {
  admin: SupabaseClient<Database>;
  url: string;
  tenantA: string;
  tenantB: string;
  usuarios: UsuarioHito[];
  duenoA: UsuarioHito;
  recepcionA: UsuarioHito;
  duenoB: UsuarioHito;
  recepcionB: UsuarioHito;
  nombreDe: (tenantId: string) => string;
  cleanup: () => Promise<void>;
};

const NOMBRE_A = "T11 Gimnasio A";
const NOMBRE_B = "T11 Gimnasio B";
const PREFIJO_CORREO = "t11-";

function correoDePrueba(): string {
  return `${PREFIJO_CORREO}${crypto.randomUUID()}@example.test`;
}

type CuentaRegistrada = {
  email: string;
  tenantId: string;
  rol: RolHito;
};

/**
 * Prepara dos gimnasios con un dueño y una recepción cada uno usando el mismo
 * camino que el alta real, y deja las cookies de sesión con el formato exacto
 * que escribe `@supabase/ssr` para poder pedirle páginas al servidor de Next.
 */
export async function crearFixtureHito1(): Promise<FixtureHito1> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) throw new Error("Faltan variables de Supabase para integración");

  const admin = createClient<Database>(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const tenantIds: string[] = [];
  const cuentasCreadas: CuentaRegistrada[] = [];
  const userIds = new Set<string>();
  const usuarios: UsuarioHito[] = [];

  const crearGimnasio = async (nombre: string, telefono: string) => {
    const emailDueno = correoDePrueba();
    const emailRecepcion = correoDePrueba();
    const resultado = await altaGimnasio(admin, {
      nombre,
      telefono,
      dueno: emailDueno,
      recepcion: [emailRecepcion],
    });
    tenantIds.push(resultado.tenantId);
    const cuentaDueno = resultado.cuentas.find((cuenta) => cuenta.rol === "dueno");
    const cuentaRecepcion = resultado.cuentas.find((cuenta) => cuenta.rol === "recepcion");
    if (!cuentaDueno || !cuentaRecepcion) throw new Error(`El alta de ${nombre} no devolvió las cuentas esperadas`);
    for (const cuenta of [cuentaDueno, cuentaRecepcion]) {
      cuentasCreadas.push({ email: cuenta.email, tenantId: resultado.tenantId, rol: cuenta.rol });
    }
    return { tenantId: resultado.tenantId, cuentaDueno, cuentaRecepcion };
  };

  const cookiesDe = async (email: string, password: string): Promise<string> => {
    const almacen = new Map<string, string>();
    const servidor = createServerClient<Database>(url, anonKey, {
      cookies: {
        getAll: () => [...almacen.entries()].map(([name, value]) => ({ name, value })),
        setAll: (cookies) => {
          for (const { name, value, options } of cookies) {
            if (options.maxAge === 0) almacen.delete(name);
            else almacen.set(name, value);
          }
        },
      },
    });
    const login = await servidor.auth.signInWithPassword({ email, password });
    if (login.error) throw new Error(`No se pudo firmar la sesión de ${email}: ${login.error.message}`);
    if (almacen.size === 0) throw new Error(`Supabase no escribió cookies para ${email}`);
    return [...almacen.entries()].map(([name, value]) => `${name}=${value}`).join("; ");
  };

  const prepararUsuario = async (tenantId: string, cuenta: CuentaAlta): Promise<UsuarioHito> => {
    if (cuenta.rol !== "dueno" && cuenta.rol !== "recepcion") {
      throw new Error(`Rol inesperado en el alta: ${cuenta.rol}`);
    }
    const client = createClient<Database>(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const login = await client.auth.signInWithPassword({
      email: cuenta.email,
      password: cuenta.passwordTemporal,
    });
    if (login.error) throw new Error(`No se pudo iniciar sesión como ${cuenta.email}: ${login.error.message}`);
    const userId = login.data.user?.id;
    if (!userId) throw new Error(`Supabase no devolvió el usuario de ${cuenta.email}`);
    userIds.add(userId);
    const usuario: UsuarioHito = {
      rol: cuenta.rol,
      email: cuenta.email,
      userId,
      tenantId,
      client,
      cookieHeader: await cookiesDe(cuenta.email, cuenta.passwordTemporal),
    };
    usuarios.push(usuario);
    return usuario;
  };

  const cleanup = async (): Promise<void> => {
    const fallos: string[] = [];
    for (const id of userIds) {
      const borrado = await admin.auth.admin.deleteUser(id);
      if (borrado.error && !/not found/i.test(borrado.error.message)) {
        fallos.push(`No se pudo borrar un usuario por id: ${borrado.error.message}`);
      }
    }
    // Si la preparación falló antes de registrar el id, se busca por correo.
    for (const cuenta of cuentasCreadas) {
      const restante = await buscarUsuarioPorCorreo(admin, cuenta.email);
      if (restante) {
        const borrado = await admin.auth.admin.deleteUser(restante.id);
        if (borrado.error && !/not found/i.test(borrado.error.message)) {
          fallos.push(`No se pudo borrar ${cuenta.email}: ${borrado.error.message}`);
        }
      }
    }
    for (const tenantId of tenantIds) {
      const borrado = await admin.from("tenants").delete().eq("id", tenantId);
      if (borrado.error) fallos.push(`No se pudo borrar el gimnasio ${tenantId}: ${borrado.error.message}`);
    }
    for (const cuenta of cuentasCreadas) {
      if (await buscarUsuarioPorCorreo(admin, cuenta.email)) {
        fallos.push(`Quedó el usuario ${cuenta.email} sin borrar`);
      }
    }
    for (const tenantId of tenantIds) {
      const restante = await admin.from("tenants").select("id").eq("id", tenantId);
      if (restante.error) fallos.push(`No se pudo verificar el gimnasio ${tenantId}: ${restante.error.message}`);
      else if ((restante.data ?? []).length > 0) fallos.push(`Quedó el gimnasio ${tenantId} sin borrar`);
    }
    if (fallos.length > 0) throw new Error(`Limpieza incompleta: ${fallos.join(" | ")}`);
  };

  try {
    const gimnasioA = await crearGimnasio(NOMBRE_A, "+59170000101");
    const gimnasioB = await crearGimnasio(NOMBRE_B, "+59170000102");
    const duenoA = await prepararUsuario(gimnasioA.tenantId, gimnasioA.cuentaDueno);
    const recepcionA = await prepararUsuario(gimnasioA.tenantId, gimnasioA.cuentaRecepcion);
    const duenoB = await prepararUsuario(gimnasioB.tenantId, gimnasioB.cuentaDueno);
    const recepcionB = await prepararUsuario(gimnasioB.tenantId, gimnasioB.cuentaRecepcion);
    return {
      admin,
      url,
      tenantA: gimnasioA.tenantId,
      tenantB: gimnasioB.tenantId,
      usuarios,
      duenoA,
      recepcionA,
      duenoB,
      recepcionB,
      nombreDe: (tenantId) => {
        if (tenantId === gimnasioA.tenantId) return NOMBRE_A;
        if (tenantId === gimnasioB.tenantId) return NOMBRE_B;
        return "";
      },
      cleanup,
    };
  } catch (error) {
    try {
      await cleanup();
    } catch (limpieza) {
      const original = error instanceof Error ? error.message : String(error);
      const detalle = limpieza instanceof Error ? limpieza.message : String(limpieza);
      throw new Error(`${original} | ${detalle}`);
    }
    throw error;
  }
}
