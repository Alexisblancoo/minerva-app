import { describe, expect, it } from "vitest";
import { diasEntre, esFechaISO, hoyEnLaPaz, sumarDuracion } from "./fecha";

describe("esFechaISO", () => {
  it("acepta fechas válidas y rechaza formatos o fechas imposibles", () => {
    expect(esFechaISO("2027-02-28")).toBe(true);
    expect(esFechaISO("2027-02-30")).toBe(false);
    expect(esFechaISO("2027-13-01")).toBe(false);
    expect(esFechaISO("27-02-28")).toBe(false);
  });
});

describe("hoyEnLaPaz", () => {
  it.each([
    ["2026-11-16T02:00:00Z", "2026-11-15"],
    ["2026-11-16T03:59:59Z", "2026-11-15"],
    ["2026-11-16T04:00:00Z", "2026-11-16"],
    ["2027-01-01T03:00:00Z", "2026-12-31"],
  ])("convierte %s a %s", (entrada, esperado) => {
    expect(hoyEnLaPaz(new Date(entrada))).toBe(esperado);
  });
});

describe("sumarDuracion", () => {
  it.each([
    ["2026-11-15", "meses", 1, "2026-12-15"],
    ["2026-12-15", "meses", 1, "2027-01-15"],
    ["2027-01-31", "meses", 1, "2027-02-28"],
    ["2028-01-31", "meses", 1, "2028-02-29"],
    ["2027-01-31", "meses", 3, "2027-04-30"],
    ["2026-11-30", "meses", 3, "2027-02-28"],
    ["2026-12-25", "dias", 7, "2027-01-01"],
    ["2028-02-28", "dias", 1, "2028-02-29"],
  ] as const)("suma %i %s a %s", (fecha, unidad, cantidad, esperado) => {
    expect(sumarDuracion(fecha, { unidad, cantidad })).toBe(esperado);
  });

  it.each([0, -1, 1.5])("rechaza cantidad %s", (cantidad) => {
    expect(() => sumarDuracion("2026-01-01", { unidad: "dias", cantidad })).toThrow(RangeError);
  });
  it("rechaza una fecha imposible", () => {
    expect(() => sumarDuracion("2027-02-30", { unidad: "meses", cantidad: 1 })).toThrow(RangeError);
  });
});

describe("diasEntre", () => {
  it("calcula diferencias de calendario con signo", () => {
    expect(diasEntre("2026-12-15", "2026-12-15")).toBe(0);
    expect(diasEntre("2026-12-15", "2026-12-16")).toBe(1);
    expect(diasEntre("2026-12-16", "2026-12-15")).toBe(-1);
  });
});
