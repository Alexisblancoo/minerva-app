import { randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { z } from "zod";

const require = createRequire(import.meta.url);
const { loadEnvConfig } = require("@next/env") as typeof import("@next/env");

const correo = z.string().email().transform((value) => value.toLowerCase());
const altaSchema = z.object({
  nombre: z.string().min(1).max(120),
  telefono: z.string().regex(/^\+591\d{8}$/, "debe tener el formato +591 seguido de 8 dígitos"),
  dueno: correo,
  recepcion: z.array(correo).max(5).default([]),
}).superRefine((value, ctx) => {
  const emails = [value.dueno, ...value.recepcion];
  if (new Set(emails).size !== emails.length) {
    ctx.addIssue({ code: "custom", message: "Los correos deben ser distintos entre sí" });
  }
});

export type AltaInput = z.input<typeof altaSchema>;
export type CuentaAlta = { email: string; rol: "dueno" | "recepcion"; passwordTemporal: string };
export type ResultadoAlta = { tenantId: string; cuentas: CuentaAlta[] };

function contraseñaTemporal(): string {
  const bytes = randomBytes(24);
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  const resultado = Array.from(bytes, (byte) => chars[byte % chars.length]).join("");
  return `${resultado}Aa7`;
}

function mensajeError(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Error desconocido";
}

export async function altaGimnasio(admin: SupabaseClient, entrada: AltaInput): Promise<ResultadoAlta> {
  const validado = altaSchema.parse(entrada);
  const tenant = await admin.from("tenants").insert({ nombre: validado.nombre, telefono_contacto: validado.telefono, estado_suscripcion: "piloto" }).select("id").single();
  if (tenant.error) throw new Error(`No se pudo crear el gimnasio: ${tenant.error.message}`);

  const idsCreados: string[] = [];
  const cuentas: CuentaAlta[] = [];
  const usuarios = [{ email: validado.dueno, rol: "dueno" as const }, ...validado.recepcion.map((email) => ({ email, rol: "recepcion" as const }))];
  let correoEnCurso = usuarios[0]?.email ?? "desconocido";
  try {
    for (const usuario of usuarios) {
      correoEnCurso = usuario.email;
      const passwordTemporal = contraseñaTemporal();
      const creado = await admin.auth.admin.createUser({ email: usuario.email, password: passwordTemporal, email_confirm: true });
      if (creado.error) throw new Error(creado.error.message);
      idsCreados.push(creado.data.user.id);
      const membresia = await admin.from("tenant_users").insert({ tenant_id: tenant.data.id, user_id: creado.data.user.id, rol: usuario.rol });
      if (membresia.error) throw new Error(membresia.error.message);
      cuentas.push({ email: usuario.email, rol: usuario.rol, passwordTemporal });
    }
  } catch (error) {
    const fallidos = await Promise.all(idsCreados.map((id) => admin.auth.admin.deleteUser(id)));
    const tenantBorrado = await admin.from("tenants").delete().eq("id", tenant.data.id);
    const erroresRollback = [...fallidos.filter((result) => result.error).map((result) => result.error?.message), tenantBorrado.error?.message].filter(Boolean);
    const detalleRollback = erroresRollback.length ? ` Además, falló la limpieza: ${erroresRollback.join("; ")}.` : "";
    throw new Error(`Falló el alta para ${correoEnCurso}: ${mensajeError(error)}. Se revirtió la operación.${detalleRollback}`);
  }
  return { tenantId: tenant.data.id, cuentas };
}

export function crearClienteAdmin(): SupabaseClient {
  loadEnvConfig(process.cwd());
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function imprimirResultado(resultado: ResultadoAlta): void {
  console.table(resultado.cuentas.map(({ email, rol, passwordTemporal }) => ({ correo: email, rol, "contraseña temporal": passwordTemporal })));
  console.log("Guardá estas contraseñas ahora: no se vuelven a mostrar.");
}

export async function buscarUsuarioPorCorreo(admin: SupabaseClient, email: string): Promise<User | null> {
  for (let page = 1; ; page += 1) {
    const result = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (result.error) throw new Error(`No se pudo consultar ${email}: ${result.error.message}`);
    const user = result.data.users.find((item) => item.email?.toLowerCase() === email.toLowerCase());
    if (user) return user;
    if (result.data.users.length < 1000) return null;
  }
}

export function argumentosAlta(args: string[]): AltaInput {
  const valores = new Map<string, string[]>();
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (!arg?.startsWith("--")) throw new Error(`Argumento inesperado: ${arg ?? ""}`);
    const valor = args[index + 1];
    if (!valor || valor.startsWith("--")) throw new Error(`Falta el valor para ${arg}`);
    const previos = valores.get(arg) ?? [];
    previos.push(valor);
    valores.set(arg, previos);
    index += 1;
  }
  const uno = (clave: string): string => {
    const lista = valores.get(clave) ?? [];
    if (lista.length !== 1) throw new Error(`Debe indicarse ${clave} una sola vez`);
    return lista[0] ?? "";
  };
  for (const clave of valores.keys()) if (!["--nombre", "--telefono", "--dueno", "--recepcion"].includes(clave)) throw new Error(`Opción desconocida: ${clave}`);
  return { nombre: uno("--nombre"), telefono: uno("--telefono"), dueno: uno("--dueno"), recepcion: valores.get("--recepcion") ?? [] };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const resultado = await altaGimnasio(crearClienteAdmin(), argumentosAlta(process.argv.slice(2)));
    imprimirResultado(resultado);
  } catch (error) {
    console.error(`Error: ${mensajeError(error)}`);
    process.exitCode = 1;
  }
}
