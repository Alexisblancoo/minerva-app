import { describe, expect, it } from "vitest";
import { armarCsvPagos, celdaSegura, rangoDelMes, type FilaExportable } from "./exportar";

const pago = (paidAt: string, socioNombre = "Ana") : FilaExportable => ({
  paidAt, socioNombre, documento: "123", planNombre: "Mensual", montoBs: 1250.5,
  metodo: "qr", fechaInicio: "2026-11-01", fechaVencimiento: "2026-11-30",
});

describe("exportación de pagos", () => {
  it("calcula los límites de mes incluyendo diciembre", () => {
    expect(rangoDelMes("2026-11")).toEqual({ desdeUtc: "2026-11-01T04:00:00.000Z", hastaUtc: "2026-12-01T04:00:00.000Z" });
    expect(rangoDelMes("2026-12")).toEqual({ desdeUtc: "2026-12-01T04:00:00.000Z", hastaUtc: "2027-01-01T04:00:00.000Z" });
    expect(() => rangoDelMes("2026-13")).toThrow(RangeError);
  });

  it("protege fórmulas y escapa los valores CSV", () => {
    for (const prefijo of ["=", "+", "-", "@", "\t"]) expect(celdaSegura(`${prefijo}2`)).toBe(`'${prefijo}2`);
    expect(celdaSegura("\r2")).toBe("\"'\r2\"");
    expect(celdaSegura("a;b\"c")).toBe('"a;b""c"');
  });

  it("arma CSV ordenado, localizado y con total", () => {
    const csv = armarCsvPagos([pago("2026-12-01T02:00:00Z", "Beto"), pago("2026-11-20T12:00:00Z", "Ana")], "2026-11");
    const lineas = csv.slice(1).split("\r\n");
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(lineas[0]).toBe("Fecha de pago;Socio;CI;Plan;Monto (Bs);Método;Desde;Hasta");
    expect(lineas[1]).toContain("20/11/2026 08:00;Ana;123;Mensual;1250,50;QR;01/11/2026;30/11/2026");
    expect(lineas[2]).toContain("30/11/2026 22:00;Beto");
    expect(lineas.at(-1)).toBe("Total;2 pagos;;;2501,00;;;;".slice(0, -1));
  });

  it("incluye encabezado y total sin pagos", () => {
    const csv = armarCsvPagos([], "2026-11");
    expect(csv).toContain("Fecha de pago;Socio;CI;Plan;Monto (Bs);Método;Desde;Hasta\r\n\r\nTotal;0 pagos;;;0,00;;;");
  });
});
