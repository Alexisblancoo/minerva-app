import { describe, expect, it } from "vitest";
import { limpiarBusqueda, normalizarTelefono, esquemaSocio, sinAcentos } from "./esquemas";
describe("normalizarTelefono", () => {
  it.each(["70012345", "60000000", "700 12345", "700-12345", "(700)12345", "+59170012345", "59170012345", "+12025550123"]) ("normaliza %s", v => expect(normalizarTelefono(v)).not.toBeNull());
  it.each(["50012345", "1234567", "+012345678", "abc", "+1 2"]) ("rechaza %s", v => expect(normalizarTelefono(v)).toBeNull());
});
it("limpia operadores del filtro sin perder letras ni acentos", () => {
  expect(limpiarBusqueda("María, (Rojas) 50%_ _?-")).toBe("María Rojas 50 -");
  expect(esquemaSocio.safeParse({ nombreCompleto: " Ana ", telefono: "70012345", documento: "  " }).data).toMatchObject({ nombreCompleto: "Ana", telefono: "+59170012345", documento: null });
});

it("quita acentos como la función de PostgreSQL", () => {
  expect(sinAcentos("Á É Í Ó Ú Ü Ñ" )).toBe("a e i o u u n");
  expect(sinAcentos("Peña" )).toBe("pena");
  expect(sinAcentos("minerva" )).toBe("minerva");
});
