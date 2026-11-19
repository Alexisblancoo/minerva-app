import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { IntegrationFixture } from "./ayudas";
import { createFixture } from "./ayudas";
import { buscarSocios, contarSocios } from "@/lib/socios/datos";
import { listarPorVencer, listarVencidos, obtenerResumen } from "@/lib/panel/datos";

describe("búsqueda y panel T17", () => {
  let fixture: IntegrationFixture;
  const prefijo = "t17-";
  let planes: { id: string; tenant_id: string }[] = [];
  let sociosA: { id: string; nombre_completo: string; tenant_id: string }[] = [];
  let socioB = "";
  let usuariosBase = 0;

  async function contarUsuarios(): Promise<number> {
    let pagina = 1;
    let total = 0;
    while (true) {
      const resultado = await fixture.admin.auth.admin.listUsers({ page: pagina, perPage: 1000 });
      if (resultado.error) throw resultado.error;
      total += resultado.data.users.length;
      if (resultado.data.users.length < 1000) return total;
      pagina += 1;
    }
  }

  beforeAll(async () => {
    fixture = await createFixture();
    usuariosBase = (await contarUsuarios()) - fixture.userIds.length;
    const nuevoPlan = await fixture.admin.from("planes").insert({
      tenant_id: fixture.tenantA,
      nombre: `${prefijo} mensual`,
      duracion_unidad: "meses",
      duracion_cantidad: 1,
      precio_bs: 100,
    }).select("id,tenant_id").single();
    if (nuevoPlan.error) throw nuevoPlan.error;
    planes = [nuevoPlan.data];

    const nuevosSocios = await fixture.admin.from("socios").insert([
      { tenant_id: fixture.tenantA, nombre_completo: "María t17", telefono_whatsapp: "+59170000011", documento: `${prefijo}maria`, estado: "activo", fecha_vencimiento_actual: "2026-11-30" },
      { tenant_id: fixture.tenantA, nombre_completo: "José t17", telefono_whatsapp: "+59170000012", documento: `${prefijo}jose`, estado: "activo", fecha_vencimiento_actual: "2026-11-19" },
      { tenant_id: fixture.tenantA, nombre_completo: "Peña t17", telefono_whatsapp: "+59170000013", documento: `${prefijo}pena`, estado: "activo", fecha_vencimiento_actual: "2026-11-27" },
      { tenant_id: fixture.tenantA, nombre_completo: "Pena t17", telefono_whatsapp: "+59170000014", documento: `${prefijo}sin-pena`, estado: "activo", fecha_vencimiento_actual: null },
      { tenant_id: fixture.tenantA, nombre_completo: "Al día t17", telefono_whatsapp: "+59170000015", documento: `${prefijo}al-dia`, estado: "activo", fecha_vencimiento_actual: "2026-12-01" },
      { tenant_id: fixture.tenantA, nombre_completo: "Inactivo t17", telefono_whatsapp: "+59170000016", documento: `${prefijo}inactivo`, estado: "inactivo", fecha_vencimiento_actual: "2026-11-10" },
    ]).select("id,nombre_completo,tenant_id");
    if (nuevosSocios.error) throw nuevosSocios.error;
    sociosA = nuevosSocios.data;
    const nuevoSocioB = await fixture.admin.from("socios").insert({
      tenant_id: fixture.tenantB,
      nombre_completo: "María t17 B",
      telefono_whatsapp: "+59170000017",
      documento: `${prefijo}b`,
    }).select("id").single();
    if (nuevoSocioB.error) throw nuevoSocioB.error;
    socioB = nuevoSocioB.data.id;
  }, 30_000);

  afterAll(async () => {
    await fixture.cleanup();
    const sociosRestantes = await fixture.admin.from("socios").select("id").ilike("documento", `${prefijo}%`);
    const planesRestantes = await fixture.admin.from("planes").select("id").ilike("nombre", `${prefijo}%`);
    expect(sociosRestantes.data).toEqual([]);
    expect(planesRestantes.data).toEqual([]);
    expect(await contarUsuarios()).toBe(usuariosBase);
  }, 30_000);

  it("busca sin acentos, respeta el tenant y no permite editar campos calculados", async () => {
    const maria = await buscarSocios(fixture.ownerA, { q: "maria" });
    expect(maria.ok && maria.datos.some((socio) => socio.nombreCompleto === "María t17")).toBe(true);
    const jose = await buscarSocios(fixture.ownerA, { q: "JOSE" });
    expect(jose.ok && jose.datos.some((socio) => socio.nombreCompleto === "José t17")).toBe(true);
    const pena = await buscarSocios(fixture.ownerA, { q: "peña" });
    const sinEnie = await buscarSocios(fixture.ownerA, { q: "pena" });
    expect(pena.ok && pena.datos.some((socio) => socio.nombreCompleto === "Peña t17")).toBe(true);
    expect(sinEnie.ok && sinEnie.datos.some((socio) => socio.nombreCompleto === "Peña t17")).toBe(true);
    expect(maria.ok && maria.datos.some((socio) => socio.id === socioB)).toBe(false);

    const mariaId = sociosA.find((socio) => socio.nombre_completo === "María t17")?.id;
    if (!mariaId) throw new Error("Falta el socio de prueba");
    const directo = await fixture.ownerA.from("socios").update({ nombre_busqueda: "forzado" } as never).eq("id", mariaId);
    expect(directo.error).not.toBeNull();
    const editar = await fixture.admin.from("socios").update({ nombre_completo: "María Actualizada t17" }).eq("id", mariaId);
    expect(editar.error).toBeNull();
    const actualizado = await fixture.admin.from("socios").select("nombre_busqueda").eq("id", mariaId).single();
    expect(actualizado.data?.nombre_busqueda).toBe("maria actualizada t17");
  });

  it("restringe resumen_panel a dueños del tenant y calcula el mes en La Paz", async () => {
    const recepcion = await obtenerResumen(fixture.receptionA, fixture.tenantA);
    expect(recepcion).toEqual({ ok: false, error: "permiso" });
    const otroTenant = await fixture.ownerA.rpc("resumen_panel", { p_tenant_id: fixture.tenantB });
    expect(otroTenant.error?.message).toContain("permiso");

    const ids = new Map(sociosA.map((socio) => [socio.nombre_completo, socio.id]));
    const pagoDatos = [
      { nombre: "María t17", monto: 10, paid_at: "2026-12-01T02:00:00Z" },
      { nombre: "José t17", monto: 20, paid_at: "2026-11-01T03:00:00Z" },
      { nombre: "Peña t17", monto: 30, paid_at: "2026-11-15T15:00:00Z" },
    ];
    for (const pago of pagoDatos) {
      const socioId = ids.get(pago.nombre);
      if (!socioId) throw new Error("Falta el socio para pago de prueba");
      const insertado = await fixture.admin.from("pagos").insert({
        tenant_id: fixture.tenantA,
        socio_id: socioId,
        plan_id: planes[0]?.id ?? "",
        registrado_por: fixture.userIds[0] ?? "",
        monto_bs: pago.monto,
        metodo: "efectivo",
        fecha_inicio: "2026-11-01",
        fecha_vencimiento: "2026-12-01",
        paid_at: pago.paid_at,
      });
      expect(insertado.error).toBeNull();
    }

    const resumen = await fixture.ownerA.rpc("resumen_panel", { p_tenant_id: fixture.tenantA, p_hoy: "2026-11-30" });
    expect(resumen.error).toBeNull();
    expect(resumen.data?.[0]).toMatchObject({
      ingresos_mes_bs: 40,
      pagos_mes: 2,
      ingresos_mes_anterior_bs: 20,
      socios_activos: 5,
      vencidos: 2,
      vencen_semana: 2,
    });
  });

  it("lista alertas, cuenta y filtra socios con ambos órdenes y registra el plan actual", async () => {
    const vencidos = await listarVencidos(fixture.ownerA, { hoy: "2026-11-25" });
    expect(vencidos.ok && vencidos.datos.map((socio) => socio.nombreCompleto)).toEqual(["José t17"]);
    const porVencer = await listarPorVencer(fixture.ownerA, { hoy: "2026-11-20" });
    expect(porVencer.ok && porVencer.datos.map((socio) => socio.nombreCompleto)).toEqual(["Peña t17"]);

    const fecha = "2026-11-20";
    const filtros = ["deben", "vencen_pronto", "al_dia", "sin_pago"] as const;
    const esperados = {
      deben: ["José t17"],
      vencen_pronto: ["Peña t17"],
      al_dia: ["María Actualizada t17", "Al día t17"],
      sin_pago: ["Pena t17"],
    };
    for (const filtro of filtros) {
      const resultado = await buscarSocios(fixture.ownerA, { filtro, hoy: fecha });
      expect(resultado.ok && resultado.datos.map((socio) => socio.nombreCompleto)).toEqual(esperados[filtro]);
    }
    const conteo = await contarSocios(fixture.ownerA, { hoy: fecha });
    expect(conteo.ok && conteo.datos).toMatchObject({ todos: 5, deben: 1, vencen_pronto: 1, al_dia: 2, sin_pago: 1 });
    const porFecha = await buscarSocios(fixture.ownerA, { q: prefijo, orden: "vencimiento" });
    const porNombre = await buscarSocios(fixture.ownerA, { q: prefijo, orden: "nombre" });
    expect(porFecha.ok && porFecha.datos[0]?.nombreCompleto).toBe("José t17");
    expect(porNombre.ok && porNombre.datos[0]?.nombreCompleto).toBe("Al día t17");

    const planId = planes[0]?.id;
    const socioId = sociosA.find((socio) => socio.nombre_completo === "Pena t17")?.id;
    if (!planId || !socioId) throw new Error("Faltan datos del pago de prueba");
    const registro = await fixture.ownerA.rpc("registrar_pago", { p_socio_id: socioId, p_plan_id: planId, p_metodo: "efectivo" });
    expect(registro.error).toBeNull();
    const socioConPlan = await buscarSocios(fixture.ownerA, { q: "t17-sin" });
    expect(socioConPlan.ok && socioConPlan.datos[0]?.planActual).toBe(`${prefijo} mensual`);
    const directo = await fixture.ownerA.from("socios").update({ plan_actual_id: planId } as never).eq("id", socioId);
    expect(directo.error).not.toBeNull();
  });
});
