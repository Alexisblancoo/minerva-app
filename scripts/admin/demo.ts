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
    const tenants = await admin.from("tenants").select("id").eq("nombre", nombre).eq("telefono_contacto", telefono);
    if (tenants.error) throw new Error(`No se pudo consultar el gimnasio demo: ${tenants.error.message}`);
    const ids = (tenants.data ?? []).map((row) => row.id);
    if (ids.length) {
      const deleted = await admin.from("tenants").delete().in("id", ids);
      if (deleted.error) throw new Error(`No se pudo borrar el gimnasio demo: ${deleted.error.message}`);
    }
    for (const email of [dueno, recepcion]) {
      const existing = await buscarUsuarioPorCorreo(admin, email);
      if (existing) {
        const deleted = await admin.auth.admin.deleteUser(existing.id);
        if (deleted.error) throw new Error(`No se pudo borrar ${email}: ${deleted.error.message}`);
      }
    }
  }
  const resultado = await altaGimnasio(admin, { nombre, telefono, dueno, recepcion: [recepcion] });
  imprimirResultado(resultado);
  const tenant = await admin.from("tenants").select("id").eq("nombre", nombre).eq("telefono_contacto", telefono).single();
  if (tenant.error) throw tenant.error;
  const owner = await buscarUsuarioPorCorreo(admin, dueno);
  if (!owner) throw new Error("No se encontró el dueño demo.");
  const planDefs = [
    ["Mensual", "meses", 1, 200, true], ["Trimestral", "meses", 3, 540, true],
    ["Pase semanal", "dias", 7, 70, true], ["Anual", "meses", 12, 1900, false],
  ] as const;
  const planes: { id: string; nombre: string; duracion_unidad: "dias" | "meses"; duracion_cantidad: number; precio_bs: number }[] = [];
  for (const [planNombre, unidad, cantidad, precio, activo] of planDefs) {
    const creado = await admin.from("planes").insert({ tenant_id: tenant.data.id, nombre: planNombre, duracion_unidad: unidad, duracion_cantidad: cantidad, precio_bs: precio, activo }).select("id,nombre,duracion_unidad,duracion_cantidad,precio_bs").single();
    if (creado.error) throw creado.error;
    planes.push(creado.data as typeof planes[number]);
  }
  const nombres = ["María Rojas", "Diego Quispe", "Lucía Mamani", "José Flores", "Camila Choque", "Mateo Vargas", "Valeria Condori", "Andrés Lima", "Sofía Callisaya", "Bruno Paredes", "Elena Arce", "Nicolás Copa", "Daniela Tórrez", "Gabriel Soria"];
  const offsets: (number | null)[] = [10, 13, 16, 19, 22, 1, 3, 6, 0, -2, -9, -30, null, null];
  const partesHoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/La_Paz", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const hoy = `${partesHoy.find(p => p.type === "year")?.value}-${partesHoy.find(p => p.type === "month")?.value}-${partesHoy.find(p => p.type === "day")?.value}`;
  const socios: { id: string; fecha: string | null }[] = [];
  for (let i = 0; i < nombres.length; i += 1) {
    const venc = offsets[i] === null ? null : (() => { const d = new Date(`${hoy}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + (offsets[i] ?? 0)); return d.toISOString().slice(0, 10); })();
    const creado = await admin.from("socios").insert({ tenant_id: tenant.data.id, nombre_completo: nombres[i] ?? "Socio Demo", telefono_whatsapp: `+5917000${String(1000 + i).slice(-4)}`, documento: `DEMO${String(i + 1).padStart(3, "0")}`, estado: i === 13 ? "inactivo" : "activo", fecha_vencimiento_actual: venc }).select("id,fecha_vencimiento_actual").single();
    if (creado.error) throw creado.error;
    socios.push({ id: creado.data.id, fecha: creado.data.fecha_vencimiento_actual });
  }
  const pagos: { tenant_id: string; socio_id: string; plan_id: string; registrado_por: string; monto_bs: number; metodo: string; fecha_inicio: string; fecha_vencimiento: string; paid_at: string }[] = [];
  for (let i = 0; i < socios.length; i += 1) {
    const socio = socios[i];
    if (!socio?.fecha) continue;
    const plan = planes[i === 5 || i === 6 || i === 7 ? 2 : 0];
    if (!plan) continue;
    const vencimiento = socio.fecha;
    const repeticiones = i === 0 ? 3 : 1;
    for (let n = repeticiones - 1; n >= 0; n -= 1) {
      const fin = n === 0 ? vencimiento : (() => { const ant = new Date(`${vencimiento}T00:00:00Z`); ant.setUTCMonth(ant.getUTCMonth() - n); return ant.toISOString().slice(0, 10); })();
      const comienzo = (() => { const base = new Date(`${fin}T00:00:00Z`); if (plan.duracion_unidad === "dias") base.setUTCDate(base.getUTCDate() - plan.duracion_cantidad); else { const day = base.getUTCDate(); base.setUTCDate(1); base.setUTCMonth(base.getUTCMonth() - plan.duracion_cantidad); const last = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0)).getUTCDate(); base.setUTCDate(Math.min(day, last)); } return base.toISOString().slice(0, 10); })();
      pagos.push({ tenant_id: tenant.data.id, socio_id: socio.id, plan_id: plan.id, registrado_por: owner.id, monto_bs: plan.precio_bs, metodo: "efectivo", fecha_inicio: comienzo, fecha_vencimiento: fin, paid_at: `${comienzo}T15:00:00.000Z` });
    }
  }
  const inserted = pagos.length ? await admin.from("pagos").insert(pagos) : { error: null };
  if (inserted.error) throw inserted.error;
  console.log(`Demo lista: ${planes.length} planes, ${socios.length} socios y ${pagos.length} pagos.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await ejecutar(process.argv.slice(2));
  } catch (error) {
    console.error(`Error: ${error instanceof Error ? error.message : JSON.stringify(error)}`);
    process.exitCode = 1;
  }
}
