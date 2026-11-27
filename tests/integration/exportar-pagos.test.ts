import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { listarPagosDelMes } from "@/lib/pagos/datos";
import { createFixture, type IntegrationFixture } from "./ayudas";

describe("exportación de pagos T21", () => {
  let fixture: IntegrationFixture;
  const prefijo = "t21-";
  let usuariosBase = 0;
  let sociosIds: string[] = [];
  let planA = "";
  let planB = "";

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
    const planes = await fixture.admin.from("planes").insert([
      { tenant_id: fixture.tenantA, nombre: `${prefijo} A`, duracion_unidad: "meses", duracion_cantidad: 1, precio_bs: 100 },
      { tenant_id: fixture.tenantB, nombre: `${prefijo} B`, duracion_unidad: "meses", duracion_cantidad: 1, precio_bs: 100 },
    ]).select("id,tenant_id");
    if (planes.error) throw planes.error;
    planA = planes.data.find((plan) => plan.tenant_id === fixture.tenantA)?.id ?? "";
    planB = planes.data.find((plan) => plan.tenant_id === fixture.tenantB)?.id ?? "";
    const socios = await fixture.admin.from("socios").insert([
      { tenant_id: fixture.tenantA, nombre_completo: `${prefijo} Ana`, documento: `${prefijo}a`, telefono_whatsapp: "+59170000031" },
      { tenant_id: fixture.tenantB, nombre_completo: `${prefijo} Beto`, documento: `${prefijo}b`, telefono_whatsapp: "+59170000032" },
    ]).select("id,tenant_id");
    if (socios.error) throw socios.error;
    sociosIds = socios.data.map((socio) => socio.id);
    const socioA = socios.data.find((socio) => socio.tenant_id === fixture.tenantA)?.id;
    const socioB = socios.data.find((socio) => socio.tenant_id === fixture.tenantB)?.id;
    if (!socioA || !socioB || !planA || !planB) throw new Error("Faltan datos de la fixture T21");
    const pagos = await fixture.admin.from("pagos").insert([
      { tenant_id: fixture.tenantA, socio_id: socioA, plan_id: planA, registrado_por: fixture.userIds[0] ?? "", monto_bs: 100, metodo: "qr", fecha_inicio: "2026-11-01", fecha_vencimiento: "2026-12-01", paid_at: "2026-12-01T02:00:00Z" },
      { tenant_id: fixture.tenantA, socio_id: socioA, plan_id: planA, registrado_por: fixture.userIds[0] ?? "", monto_bs: 50, metodo: "efectivo", fecha_inicio: "2026-11-01", fecha_vencimiento: "2026-12-01", paid_at: "2026-11-15T12:00:00Z" },
      { tenant_id: fixture.tenantB, socio_id: socioB, plan_id: planB, registrado_por: fixture.userIds[2] ?? "", monto_bs: 999, metodo: "qr", fecha_inicio: "2026-11-01", fecha_vencimiento: "2026-12-01", paid_at: "2026-11-20T12:00:00Z" },
    ]);
    if (pagos.error) throw pagos.error;
  }, 30_000);

  afterAll(async () => {
    await fixture.cleanup();
    const socios = await fixture.admin.from("socios").select("id").ilike("documento", `${prefijo}%`);
    const planes = await fixture.admin.from("planes").select("id").ilike("nombre", `${prefijo}%`);
    expect(socios.data).toEqual([]);
    expect(planes.data).toEqual([]);
    expect(await contarUsuarios()).toBe(usuariosBase);
  }, 30_000);

  it("incluye el borde de La Paz y excluye el otro gimnasio", async () => {
    const resultado = await listarPagosDelMes(fixture.ownerA, "2026-11");
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.datos).toHaveLength(2);
    expect(resultado.datos.map((pago) => pago.socioNombre)).toEqual([`${prefijo} Ana`, `${prefijo} Ana`]);
    expect(resultado.datos.some((pago) => pago.paidAt === "2026-12-01T02:00:00+00:00" || pago.paidAt === "2026-12-01T02:00:00Z")).toBe(true);
    expect(resultado.datos.some((pago) => pago.socioNombre.includes("Beto"))).toBe(false);
    expect(sociosIds).toHaveLength(2);
  });
});
