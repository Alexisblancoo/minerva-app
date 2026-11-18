import { expect, it } from "vitest";
import { aEstadoFormulario, estadoFormularioInicial } from "./formulario";
it("mapea resultado de validación a estado en español", () => {
  expect(estadoFormularioInicial).toEqual({ error: null, campos: {} });
  expect(aEstadoFormulario({ ok: false, error: "validacion", campos: { nombre: "Escribí el nombre." } })).toEqual({ error: "Revisá los datos marcados.", campos: { nombre: "Escribí el nombre." } });
});
