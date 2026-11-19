import { describe, expect, it } from "vitest";
import type { ClienteDatos } from "@/lib/datos/comun";
import { obtenerResumen } from "./datos";

describe("obtenerResumen", () => {
  it("mapea permiso y errores de servicio del RPC", async () => {
    const conError = (code: string, message: string) => ({
      rpc: async () => ({ data: null, error: { code, message } }),
    }) as unknown as ClienteDatos;
    await expect(obtenerResumen(conError("P0001", "permiso"), "tenant"))
      .resolves.toEqual({ ok: false, error: "permiso" });
    await expect(obtenerResumen(conError("XX000", "fallo"), "tenant"))
      .resolves.toEqual({ ok: false, error: "servicio" });
  });
});
