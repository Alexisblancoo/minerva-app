import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { calcularVigencia, hoyEnLaPaz } from "@/lib/vigencia";
import { createFixture, type IntegrationFixture } from "./ayudas";

let f: IntegrationFixture | undefined;
beforeAll(async () => { f = await createFixture(); });
afterAll(async () => { await f?.cleanup(); });
const fixture = (): IntegrationFixture => {
  if (!f) throw new Error("Fixture no preparado");
  return f;
};

async function crearPlan(tenantId: string, nombre: string, unidad: "dias" | "meses" = "meses", cantidad = 1, activo = true) {
  const x = fixture();
  const result = await x.admin.from("planes").insert({ tenant_id: tenantId, nombre: `t13-${nombre}`, duracion_unidad: unidad, duracion_cantidad: cantidad, precio_bs: 125, activo }).select("id").single();
  if (result.error) throw result.error;
  return result.data.id;
}

async function crearSocio(tenantId: string, nombre: string, estado: "activo" | "inactivo" = "activo") {
  const x = fixture();
  const result = await x.admin.from("socios").insert({ tenant_id: tenantId, nombre_completo: `t13-${nombre}`, telefono_whatsapp: "+59170000001", estado }).select("id").single();
  if (result.error) throw result.error;
  return result.data.id;
}

describe("tablas del núcleo con RLS", () => {
  it("aísla planes, socios y pagos entre gimnasios", async () => {
    const x = fixture();
    const planB = await crearPlan(x.tenantB, "plan-b");
    const socioB = await crearSocio(x.tenantB, "socio-b");
    const pagoB = await x.admin.from("pagos").insert({ tenant_id: x.tenantB, socio_id: socioB, plan_id: planB, registrado_por: x.userIds[2] ?? "", monto_bs: 125, metodo: "qr", fecha_inicio: "2026-11-18", fecha_vencimiento: "2026-12-18" }).select("id").single();
    if (pagoB.error) throw pagoB.error;
    const rows = await x.ownerA.from("planes").select("id").eq("id", planB);
    expect(rows.data).toEqual([]);
    expect((await x.receptionA.from("socios").select("id").eq("id", socioB)).data).toEqual([]);
    const planAttempt = await x.ownerA.from("planes").insert({ tenant_id: x.tenantB, nombre: "t13-intruso", duracion_unidad: "dias", duracion_cantidad: 7, precio_bs: 5 });
    expect(planAttempt.error).not.toBeNull();
    const socioAttempt = await x.receptionA.from("socios").insert({ tenant_id: x.tenantB, nombre_completo: "t13-intruso", telefono_whatsapp: "+59170000009" });
    expect(socioAttempt.error).not.toBeNull();
    const edit = await x.ownerA.from("planes").update({ nombre: "t13-modificado" }).eq("id", planB).select("id");
    expect(edit.data).toEqual([]);
    expect((await x.admin.from("planes").select("nombre").eq("id", planB).single()).data?.nombre).toBe("t13-plan-b");
    expect((await x.ownerA.from("pagos").select("id").eq("id", pagoB.data.id)).data).toEqual([]);
  });

  it("reserva crear y editar planes al dueño", async () => {
    const x = fixture();
    const denied = await x.receptionA.from("planes").insert({ tenant_id: x.tenantA, nombre: "t13-no-plan", duracion_unidad: "dias", duracion_cantidad: 7, precio_bs: 5 });
    expect(denied.error).not.toBeNull();
    const planId = await crearPlan(x.tenantA, "dueno");
    expect((await x.ownerA.from("planes").update({ activo: false }).eq("id", planId).select("id")).data).toHaveLength(1);
    expect((await x.receptionA.from("planes").update({ activo: true }).eq("id", planId).select("id")).data).toEqual([]);
  });

  it("recepción administra socios, pero nadie borra ni escribe vencimiento", async () => {
    const x = fixture();
    const insert = await x.receptionA.from("socios").insert({ tenant_id: x.tenantA, nombre_completo: "t13-socio-editable", telefono_whatsapp: "+59170000002" }).select("id").single();
    expect(insert.error).toBeNull();
    const id = insert.data?.id;
    if (!id) throw new Error("No se creó el socio");
    expect((await x.receptionA.from("socios").update({ nombre_completo: "t13-socio-editado", estado: "inactivo" }).eq("id", id).select("id")).data).toHaveLength(1);
    const directo = await x.admin.from("socios").update({ fecha_vencimiento_actual: "2027-01-01" }).eq("id", id);
    expect(directo.error).toBeNull();
    const before = (await x.admin.from("socios").select("fecha_vencimiento_actual").eq("id", id).single()).data?.fecha_vencimiento_actual;
    const denied = await x.receptionA.from("socios").update({ fecha_vencimiento_actual: "2027-01-01" }).eq("id", id);
    expect(denied.error).not.toBeNull();
    const after = await x.admin.from("socios").select("fecha_vencimiento_actual").eq("id", id).single();
    expect(after.data?.fecha_vencimiento_actual).toBe(before);
    const deletion = await x.ownerA.from("socios").delete().eq("id", id).select("id");
    expect(deletion.error || deletion.data?.length === 0).toBeTruthy();
  });

  it("no permite mutaciones directas de pagos", async () => {
    const x = fixture();
    const planId = await crearPlan(x.tenantA, "solo-rpc");
    const socioId = await crearSocio(x.tenantA, "solo-rpc");
    const result = await x.ownerA.rpc("registrar_pago", { p_socio_id: socioId, p_plan_id: planId, p_metodo: "efectivo" });
    expect(result.error).toBeNull();
    const pagoId = result.data?.id;
    if (!pagoId) throw new Error("No se registró el pago");
    expect((await x.ownerA.from("pagos").insert({ tenant_id: x.tenantA, socio_id: socioId, plan_id: planId, registrado_por: x.userIds[0] ?? "", monto_bs: 1, metodo: "qr", fecha_inicio: "2026-01-01", fecha_vencimiento: "2026-02-01" })).error).not.toBeNull();
    expect((await x.ownerA.from("pagos").update({ monto_bs: 9 }).eq("id", pagoId)).error).not.toBeNull();
    expect((await x.ownerA.from("pagos").delete().eq("id", pagoId)).error).not.toBeNull();
  });

  it("registra primer pago con precio y fechas locales", async () => {
    const x = fixture();
    const planId = await crearPlan(x.tenantA, "primer-pago", "meses", 1);
    const socioId = await crearSocio(x.tenantA, "primer-pago");
    const today = hoyEnLaPaz(new Date());
    const expected = calcularVigencia({ hoy: today, vencimientoActual: null, duracion: { unidad: "meses", cantidad: 1 } });
    const payment = await x.ownerA.rpc("registrar_pago", { p_socio_id: socioId, p_plan_id: planId, p_metodo: "qr" });
    expect(payment.error).toBeNull();
    expect(payment.data).toMatchObject({ fecha_inicio: expected.fechaInicio, fecha_vencimiento: expected.fechaVencimiento, monto_bs: 125 });
    expect((await x.admin.from("socios").select("fecha_vencimiento_actual").eq("id", socioId).single()).data?.fecha_vencimiento_actual).toBe(expected.fechaVencimiento);
  });

  it.each([
    ["al día", 10, "activo"],
    ["vencido", -1, "inactivo"],
  ] as const)("renueva período %s y reactiva socio", async (_caso, desplazamiento, estado) => {
    const x = fixture();
    const planId = await crearPlan(x.tenantA, `renovacion-${desplazamiento}`, "dias", 7);
    const socioId = await crearSocio(x.tenantA, `renovacion-${desplazamiento}`, estado);
    const hoy = hoyEnLaPaz(new Date());
    const current = new Date(`${hoy}T00:00:00Z`);
    current.setUTCDate(current.getUTCDate() + desplazamiento);
    const vencimiento = current.toISOString().slice(0, 10);
    await x.admin.from("socios").update({ fecha_vencimiento_actual: vencimiento }).eq("id", socioId);
    const expected = calcularVigencia({ hoy, vencimientoActual: vencimiento, duracion: { unidad: "dias", cantidad: 7 } });
    const payment = await x.ownerA.rpc("registrar_pago", { p_socio_id: socioId, p_plan_id: planId, p_metodo: "efectivo" });
    expect(payment.error).toBeNull();
    expect(payment.data?.fecha_inicio).toBe(expected.fechaInicio);
    expect((await x.admin.from("socios").select("estado").eq("id", socioId).single()).data?.estado).toBe("activo");
  });

  it("oculta socio ajeno y rechaza planes, métodos y montos inválidos", async () => {
    const x = fixture();
    const socioA = await crearSocio(x.tenantA, "errores");
    const socioB = await crearSocio(x.tenantB, "oculto");
    const planA = await crearPlan(x.tenantA, "errores");
    const planB = await crearPlan(x.tenantB, "plan-ajeno");
    const inactive = await crearPlan(x.tenantA, "plan-inactivo", "meses", 1, false);
    const errorDe = async (socio: string, plan: string, metodo = "efectivo", monto?: number) => {
      const result = await x.ownerA.rpc("registrar_pago", { p_socio_id: socio, p_plan_id: plan, p_metodo: metodo, ...(monto === undefined ? {} : { p_monto_bs: monto }) });
      return result.error?.message;
    };
    expect(await errorDe(socioB, planA)).toContain("socio_no_encontrado");
    expect(await errorDe(socioA, planB)).toContain("plan_no_valido");
    expect(await errorDe(socioA, inactive)).toContain("plan_no_valido");
    expect(await errorDe(socioA, planA, "bitcoin")).toContain("metodo_no_valido");
    expect(await errorDe(socioA, planA, "qr", -1)).toContain("monto_no_valido");
    expect((await x.admin.from("pagos").select("id").eq("socio_id", socioB)).data).toEqual([]);
  });

  it("calcula el día en America/La_Paz", async () => {
    const x = fixture();
    expect((await x.ownerA.rpc("hoy_la_paz", { p_ahora: "2026-11-19T02:00:00Z" })).data).toBe("2026-11-18");
    expect((await x.ownerA.rpc("hoy_la_paz", { p_ahora: "2026-11-19T04:00:00Z" })).data).toBe("2026-11-19");
  });

  it("coincide con calcularVigencia en bordes de días, meses y renovaciones", async () => {
    const x = fixture();
    const casos = [
      ["2027-01-31", null, "meses", 1], ["2028-01-31", null, "meses", 1],
      ["2027-03-31", null, "meses", 1], ["2026-11-30", null, "meses", 3],
      ["2026-12-25", null, "dias", 7], ["2026-12-15", null, "dias", 30],
      ["2026-12-31", null, "dias", 1], ["2026-12-10", "2027-01-31", "meses", 1],
      ["2027-01-31", "2027-01-31", "meses", 1], ["2027-02-01", "2027-01-31", "meses", 1],
      ["2027-02-01", "2027-01-31", "dias", 7], ["2027-01-01", null, "meses", 1],
    ] as const;
    for (const [hoy, vencimiento, unidad, cantidad] of casos) {
      const expected = calcularVigencia({ hoy, vencimientoActual: vencimiento, duracion: { unidad, cantidad } });
      const actual = await x.ownerA.rpc("calcular_periodo", { p_hoy: hoy, p_vencimiento_actual: vencimiento ?? "0001-01-01", p_unidad: unidad, p_cantidad: cantidad });
      expect(actual.error).toBeNull();
      expect(actual.data?.[0]).toEqual({ fecha_inicio: expected.fechaInicio, fecha_vencimiento: expected.fechaVencimiento });
    }
  });

  it("el borrado en cascada del tenant limpia planes, socios y pagos", async () => {
    const x = fixture();
    const planId = await crearPlan(x.tenantB, "cascada");
    const socioId = await crearSocio(x.tenantB, "cascada");
    await x.admin.from("pagos").insert({ tenant_id: x.tenantB, socio_id: socioId, plan_id: planId, registrado_por: x.userIds[2] ?? "", monto_bs: 0, metodo: "otro", fecha_inicio: "2026-01-01", fecha_vencimiento: "2026-02-01" });
    const deleted = await x.admin.from("tenants").delete().eq("id", x.tenantB);
    expect(deleted.error).toBeNull();
    for (const tabla of ["planes", "socios", "pagos"] as const) {
      expect((await x.admin.from(tabla).select("id").eq("tenant_id", x.tenantB)).data).toEqual([]);
    }
  });
});
