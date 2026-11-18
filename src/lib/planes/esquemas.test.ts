import { describe, expect, it } from "vitest";
import { esquemaPlan } from "./esquemas";
import { describirDuracion } from "./datos";
describe("esquemaPlan", () => {
  const base = { nombre: "Mensual", duracionUnidad: "meses", duracionCantidad: "1", precioBs: "150,50" };
  it("acepta coma decimal y texto numérico", () => expect(esquemaPlan.parse(base)).toMatchObject({ duracionCantidad: 1, precioBs: 150.5 }));
  it.each(["-1", "1.234", "100000000"]) ("rechaza precio %s", precioBs => expect(esquemaPlan.safeParse({ ...base, precioBs }).success).toBe(false));
  it("describe duración", () => {
    expect(describirDuracion({ duracionUnidad: "meses", duracionCantidad: 1 })).toBe("1 mes");
    expect(describirDuracion({ duracionUnidad: "meses", duracionCantidad: 3 })).toBe("3 meses");
    expect(describirDuracion({ duracionUnidad: "dias", duracionCantidad: 1 })).toBe("1 día");
  });
});
