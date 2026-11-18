import { describe, expect, it } from "vitest";
import { describirEstado } from "./estado";
describe("describirEstado", () => {
  it.each([[null, "Sin pago"], ["2026-12-15", "Vence pronto"], ["2026-12-16", "Vence pronto"], ["2026-12-22", "Vence pronto"], ["2026-12-23", "Al día"], ["2026-12-14", "Vencido"]] as const)("describe %s", (v, etiqueta) => expect(describirEstado("2026-12-15", v).etiqueta).toBe(etiqueta));
  it("usa singular y plural", () => {
    expect(describirEstado("2026-12-15", "2026-12-16").detalle).toContain("1 día");
    expect(describirEstado("2026-12-15", "2026-12-17").detalle).toContain("2 días");
    expect(describirEstado("2026-12-15", "2026-12-14").detalle).toContain("1 día");
  });
});
