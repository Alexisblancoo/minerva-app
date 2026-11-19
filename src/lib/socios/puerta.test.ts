import { describe, expect, it } from "vitest";
import { aSocioPuerta } from "./puerta";
import type { SocioResumen } from "./datos";

describe("aSocioPuerta", () => {
  it("mapea identidad y estado calculado", () => {
    const socio: SocioResumen = {
      id: "socio-1",
      nombreCompleto: "María Peña",
      telefono: "+59170000001",
      documento: "CI-1",
      estado: "activo",
      fechaVencimiento: "2026-11-25",
      planActual: "Mensual",
    };
    expect(aSocioPuerta(socio, "2026-11-20")).toEqual({
      id: "socio-1",
      nombreCompleto: "María Peña",
      documento: "CI-1",
      etiqueta: "Vence pronto",
      detalle: "Vence en 5 días (25/11)",
      tono: "aviso",
    });
  });
});
