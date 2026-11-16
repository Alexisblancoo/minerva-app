import { pathToFileURL } from "node:url";
import { altaGimnasio, buscarUsuarioPorCorreo, crearClienteAdmin, imprimirResultado } from "./alta-gimnasio.ts";

const nombre = "Gimnasio Demo Minerva";
const telefono = "+59170000000";
const dueno = "dueno.demo@minerva.test";
const recepcion = "recepcion.demo@minerva.test";

async function ejecutar(args: string[]): Promise<void> {
  if (args.some((arg) => arg !== "--reset") || args.filter((arg) => arg === "--reset").length > 1) {
    throw new Error("Uso: npm run admin:demo [-- --reset]");
  }
  const reset = args.includes("--reset");
  const admin = crearClienteAdmin();
  const usuario = await buscarUsuarioPorCorreo(admin, dueno);
  if (usuario && !reset) {
    console.log("La demo ya existe (dueno.demo@minerva.test); no se hizo ningún cambio.");
    return;
  }
  if (reset) {
    for (const email of [dueno, recepcion]) {
      const existing = await buscarUsuarioPorCorreo(admin, email);
      if (existing) {
        const deleted = await admin.auth.admin.deleteUser(existing.id);
        if (deleted.error) throw new Error(`No se pudo borrar ${email}: ${deleted.error.message}`);
      }
    }
    const tenants = await admin.from("tenants").select("id").eq("nombre", nombre).eq("telefono_contacto", telefono);
    if (tenants.error) throw new Error(`No se pudo consultar el gimnasio demo: ${tenants.error.message}`);
    const ids = (tenants.data ?? []).map((row) => row.id);
    if (ids.length) {
      const deleted = await admin.from("tenants").delete().in("id", ids);
      if (deleted.error) throw new Error(`No se pudo borrar el gimnasio demo: ${deleted.error.message}`);
    }
  }
  const resultado = await altaGimnasio(admin, { nombre, telefono, dueno, recepcion: [recepcion] });
  imprimirResultado(resultado);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await ejecutar(process.argv.slice(2));
  } catch (error) {
    console.error(`Error: ${error instanceof Error ? error.message : "Error desconocido"}`);
    process.exitCode = 1;
  }
}
