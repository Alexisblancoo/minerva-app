import { expect, it } from "vitest";
import type { ClienteDatos } from "@/lib/datos/comun";
import { registrarPago } from "./datos";
const base = { socioId: "00000000-0000-4000-8000-000000000001", planId: "00000000-0000-4000-8000-000000000002", metodo: "qr" };
function simular(message: string): ClienteDatos {
  return { rpc: async () => ({ data: null, error: { message, code: "P0001" } }) } as unknown as ClienteDatos;
}
it.each([
  ["socio_no_encontrado", "no_encontrado", undefined], ["plan_no_valido", "validacion", "Ese plan no está disponible."],
  ["metodo_no_valido", "validacion", "Elegí cómo pagó."], ["monto_no_valido", "validacion", "El monto no puede ser negativo."],
] as const)("mapea %s", async (mensaje, tipo, campo) => {
  const resultado = await registrarPago(simular(mensaje), base);
  expect(resultado.ok).toBe(false);
  if (!resultado.ok) { expect(resultado.error).toBe(tipo); if (campo) expect(Object.values(resultado.campos ?? {})).toContain(campo); }
});
