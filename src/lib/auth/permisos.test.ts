import { describe, expect, it } from "vitest";
import { elegirMembresia, puedeVer, rutaInicio, type Membresia } from "@/lib/auth/permisos";

describe("permisos", () => {
  it("aplica permisos por ruta y rol", () => {
    expect(puedeVer("dueno", "/panel")).toBe(true);
    expect(puedeVer("dueno", "/hoy")).toBe(true);
    expect(puedeVer("dueno", "/socios")).toBe(true);
    expect(puedeVer("dueno", "/pagos")).toBe(true);
    expect(puedeVer("dueno", "/ajustes")).toBe(true);
    expect(puedeVer("recepcion", "/panel")).toBe(false);
    expect(puedeVer("recepcion", "/hoy")).toBe(true);
    expect(puedeVer("recepcion", "/socios")).toBe(true);
    expect(puedeVer("recepcion", "/pagos")).toBe(true);
    expect(puedeVer("recepcion", "/ajustes")).toBe(false);
    expect(puedeVer("dueno", "/desconocida")).toBe(false);
  });

  it("elige inicio por rol", () => {
    expect(rutaInicio("dueno")).toBe("/panel");
    expect(rutaInicio("recepcion")).toBe("/hoy");
  });

  it("elige la membresía más antigua", () => {
    const membresia = (tenantId: string, creadaEn: string): Membresia => ({ tenantId, tenantNombre: tenantId, rol: "dueno", creadaEn });
    expect(elegirMembresia([])).toBeNull();
    expect(elegirMembresia([membresia("una", "2025-01-01")])?.tenantId).toBe("una");
    expect(elegirMembresia([membresia("tarde", "2025-03-01"), membresia("temprana", "2024-01-01"), membresia("medio", "2025-01-01")])?.tenantId).toBe("temprana");
  });
});
