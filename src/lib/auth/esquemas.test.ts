import { describe, expect, it } from "vitest";
import { credencialesSchema } from "@/lib/auth/esquemas";

describe("credencialesSchema", () => {
  it("acepta credenciales válidas y normaliza el correo", () => {
    expect(credencialesSchema.parse({ email: "  User@Example.com ", password: "abcdefgh" })).toEqual({ email: "user@example.com", password: "abcdefgh" });
  });

  it.each([
    { email: "invalido", password: "abcdefgh" },
    { email: "user@example.com", password: "1234567" },
    { email: "user@example.com", password: "x".repeat(73) },
    { email: "user@example.com" },
    { password: "abcdefgh" },
  ])("rechaza credenciales inválidas", (entrada) => {
    expect(credencialesSchema.safeParse(entrada).success).toBe(false);
  });
});
