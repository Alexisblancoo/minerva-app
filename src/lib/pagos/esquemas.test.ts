import { expect, it } from "vitest";
import { esquemaPago } from "./esquemas";
const ids = { socioId: "00000000-0000-4000-8000-000000000001", planId: "00000000-0000-4000-8000-000000000002", metodo: "qr" };
it("acepta monto vacío y coma decimal; rechaza negativos y tres decimales", () => {
  expect(esquemaPago.parse({ ...ids, montoBs: "" }).montoBs).toBeUndefined();
  expect(esquemaPago.parse({ ...ids, montoBs: "150,50" }).montoBs).toBe(150.5);
  expect(esquemaPago.safeParse({ ...ids, montoBs: "-1" }).success).toBe(false);
  expect(esquemaPago.safeParse({ ...ids, montoBs: "1.234" }).success).toBe(false);
});
