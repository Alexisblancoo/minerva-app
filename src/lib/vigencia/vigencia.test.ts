import { describe, expect, it } from "vitest";
import { hoyEnLaPaz } from "./fecha";
import { calcularVigencia, estadoDelSocio } from "./vigencia";

describe("calcularVigencia", () => {
  it.each([
    ["2026-11-15", null, { unidad: "meses", cantidad: 1 }, "2026-11-15", "2026-12-15"],
    ["2026-12-10", "2026-12-15", { unidad: "meses", cantidad: 1 }, "2026-12-15", "2027-01-15"],
    ["2026-12-15", "2026-12-15", { unidad: "meses", cantidad: 1 }, "2026-12-15", "2027-01-15"],
    ["2026-12-20", "2026-12-15", { unidad: "meses", cantidad: 1 }, "2026-12-20", "2027-01-20"],
    ["2026-11-20", null, { unidad: "dias", cantidad: 15 }, "2026-11-20", "2026-12-05"],
  ] as const)("calcula el período desde %s con vencimiento %s", (hoy, vencimientoActual, duracion, fechaInicio, fechaVencimiento) => {
    expect(calcularVigencia({ hoy, vencimientoActual, duracion })).toEqual({ fechaInicio, fechaVencimiento });
  });

  it("valida todas las fechas de entrada", () => {
    expect(() => calcularVigencia({ hoy: "2027-02-30", vencimientoActual: null, duracion: { unidad: "dias", cantidad: 1 } })).toThrow(RangeError);
  });
});

describe("estadoDelSocio", () => {
  it("representa sin pago", () => {
    expect(estadoDelSocio({ hoy: "2026-12-15", vencimiento: null })).toEqual({ estado: "sin_pago" });
  });
  it.each([
    ["2026-12-15", "2026-12-15", { estado: "al_dia", diasRestantes: 0 }],
    ["2026-12-10", "2026-12-15", { estado: "al_dia", diasRestantes: 5 }],
    ["2026-12-16", "2026-12-15", { estado: "vencido", diasAtraso: 1 }],
  ] as const)("calcula estado entre %s y %s", (hoy, vencimiento, estado) => {
    expect(estadoDelSocio({ hoy, vencimiento })).toEqual(estado);
  });
  it("integra la fecha local de Bolivia con la vigencia", () => {
    const ahora = new Date("2026-11-16T02:00:00Z");
    expect(calcularVigencia({ hoy: hoyEnLaPaz(ahora), vencimientoActual: null, duracion: { unidad: "meses", cantidad: 1 } }).fechaInicio).toBe("2026-11-15");
  });
});
