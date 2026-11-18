import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createFixture, type IntegrationFixture } from "./ayudas";
import { buscarSocios, crearSocio } from "@/lib/socios/datos";
import { crearPlan } from "@/lib/planes/datos";
import { registrarPago } from "@/lib/pagos/datos";
import { calcularVigencia, hoyEnLaPaz } from "@/lib/vigencia";
let f: IntegrationFixture | undefined;
beforeAll(async () => { f = await createFixture(); });
afterAll(async () => { await f?.cleanup(); });
const fixture = (): IntegrationFixture => { if (!f) throw new Error("Fixture no preparado"); return f; };
const datos = <T>(r: { ok: boolean; datos?: T }): T => { if (!r.ok || r.datos === undefined) throw new Error("La operación de datos falló"); return r.datos; };
describe("capa de servidor T14", () => {
  it("busca por nombre, CI y filtra caracteres del operador", async () => {
    const x = fixture();
    const insert = await x.admin.from("socios").insert([
      { tenant_id: x.tenantA, nombre_completo: "t14-María Rojas", telefono_whatsapp: "+59170000031", documento: "t14-CI31" },
      { tenant_id: x.tenantA, nombre_completo: "t14-Pedro Lima", telefono_whatsapp: "+59170000032", documento: "t14-CI32" },
    ]).select("id");
    if (insert.error) throw insert.error;
    expect(datos(await buscarSocios(x.ownerA, { q: "mar" })).map(s => s.nombreCompleto)).toContain("t14-María Rojas");
    expect(datos(await buscarSocios(x.ownerA, { q: "t14-CI32" })).map(s => s.documento)).toContain("t14-CI32");
    expect((await buscarSocios(x.ownerA, { q: "a,b)" })).ok).toBe(true);
  });
  it("mapea CI repetido, aislamiento tenant y escritura de planes por rol", async () => {
    const x = fixture();
    const entrada = { nombreCompleto: "t14-Repetido", telefono: "70000041", documento: "t14-CI-UNICO" };
    expect((await crearSocio(x.ownerA, x.tenantA, entrada)).ok).toBe(true);
    const repetido = await crearSocio(x.ownerA, x.tenantA, entrada);
    expect(repetido).toMatchObject({ ok: false, error: "duplicado", campos: { documento: "Ya hay un socio con ese CI." } });
    expect(datos(await buscarSocios(x.ownerA, { q: "t14-B" }))).toEqual([]);
    const denegado = await crearPlan(x.receptionA, x.tenantA, { nombre: "t14-denegado", duracionUnidad: "meses", duracionCantidad: 1, precioBs: 100 });
    expect(denegado.ok ? "ok" : denegado.error).toMatch(/permiso|no_encontrado/);
    expect((await x.admin.from("planes").select("id").eq("tenant_id", x.tenantA).eq("nombre", "t14-denegado")).data).toEqual([]);
  });
  it("rechaza pagos de socios ajenos y calcula fechas del pago válido", async () => {
    const x = fixture();
    const socio = await x.admin.from("socios").insert({ tenant_id: x.tenantB, nombre_completo: "t14-Ajeno", telefono_whatsapp: "+59170000051" }).select("id").single();
    const plan = await x.admin.from("planes").insert({ tenant_id: x.tenantA, nombre: "t14-Mensual", duracion_unidad: "meses", duracion_cantidad: 1, precio_bs: 100 }).select("id").single();
    if (socio.error || plan.error) throw socio.error ?? plan.error;
    expect(await registrarPago(x.ownerA, { socioId: socio.data.id, planId: plan.data.id, metodo: "qr" })).toMatchObject({ ok: false, error: "no_encontrado" });
    const propio = await x.admin.from("socios").insert({ tenant_id: x.tenantA, nombre_completo: "t14-Propio", telefono_whatsapp: "+59170000052" }).select("id").single();
    if (propio.error) throw propio.error;
    const hoy = hoyEnLaPaz(new Date());
    const vigencia = calcularVigencia({ hoy, vencimientoActual: null, duracion: { unidad: "meses", cantidad: 1 } });
    const pago = await registrarPago(x.ownerA, { socioId: propio.data.id, planId: plan.data.id, metodo: "efectivo" });
    expect(pago).toMatchObject({ ok: true, datos: { fechaInicio: vigencia.fechaInicio, fechaVencimiento: vigencia.fechaVencimiento } });
  });
});
