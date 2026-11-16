import { describe, expect, it } from "vitest";
import { parsePublicEnv, parseServerEnv } from "@/lib/env.schema";

const ENTORNO_VALIDO = {
  NEXT_PUBLIC_SUPABASE_URL: "https://proyecto.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key-de-prueba",
  SUPABASE_SERVICE_ROLE_KEY: "service-key-de-prueba",
};

function mensajeDeError(ejecutar: () => unknown): string {
  try {
    ejecutar();
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  throw new Error("se esperaba un error de validación");
}

describe("parsePublicEnv", () => {
  it("acepta un entorno válido", () => {
    expect(parsePublicEnv(ENTORNO_VALIDO)).toEqual({
      NEXT_PUBLIC_SUPABASE_URL: ENTORNO_VALIDO.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: ENTORNO_VALIDO.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    });
  });

  it("rechaza una URL que no es https", () => {
    const mensaje = mensajeDeError(() =>
      parsePublicEnv({ ...ENTORNO_VALIDO, NEXT_PUBLIC_SUPABASE_URL: "http://proyecto.supabase.co" }),
    );
    expect(mensaje).toContain("NEXT_PUBLIC_SUPABASE_URL");
  });

  it("rechaza una clave vacía", () => {
    const mensaje = mensajeDeError(() =>
      parsePublicEnv({ ...ENTORNO_VALIDO, NEXT_PUBLIC_SUPABASE_ANON_KEY: "" }),
    );
    expect(mensaje).toContain("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  });

  it("rechaza una variable ausente", () => {
    const mensaje = mensajeDeError(() => parsePublicEnv({}));
    expect(mensaje).toContain("NEXT_PUBLIC_SUPABASE_URL");
    expect(mensaje).toContain("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  });

  it("no incluye el valor rechazado en el mensaje", () => {
    const valorSecreto = "http://valor-que-no-debe-aparecer";
    const mensaje = mensajeDeError(() =>
      parsePublicEnv({ ...ENTORNO_VALIDO, NEXT_PUBLIC_SUPABASE_URL: valorSecreto }),
    );
    expect(mensaje).not.toContain("valor-que-no-debe-aparecer");
  });
});

describe("parseServerEnv", () => {
  it("acepta el entorno válido", () => {
    expect(parseServerEnv(ENTORNO_VALIDO)).toEqual({
      SUPABASE_SERVICE_ROLE_KEY: ENTORNO_VALIDO.SUPABASE_SERVICE_ROLE_KEY,
    });
  });

  it("rechaza una service role key vacía", () => {
    const mensaje = mensajeDeError(() => parseServerEnv({ SUPABASE_SERVICE_ROLE_KEY: "" }));
    expect(mensaje).toContain("SUPABASE_SERVICE_ROLE_KEY");
  });
});
