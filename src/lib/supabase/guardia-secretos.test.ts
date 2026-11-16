import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC = fileURLToPath(new URL("../../", import.meta.url));

// Las cadenas prohibidas se arman por partes para que este mismo archivo no
// figure como infractor al recorrer src/.
const SERVICE_PUBLICA = ["NEXT_PUBLIC", "SUPABASE_SERVICE"].join("_");
const IMPORTA_ADMIN = ["supabase", "admin"].join("/");
const IMPORTA_ENV_SERVER = ["env", "server"].join(".");
const DIRECTIVA_CLIENTE = ["use", "client"].join(" ");

function archivosFuente(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(dir, entrada.name);
    if (entrada.isDirectory()) {
      return archivosFuente(ruta);
    }
    return /\.(ts|tsx)$/.test(entrada.name) ? [ruta] : [];
  });
}

const ARCHIVOS = archivosFuente(SRC);
const CONTENIDOS = ARCHIVOS.map((ruta) => readFileSync(ruta, "utf8"));

describe("guardia de secretos", () => {
  it("ningún archivo de src/ usa el prefijo público para la service role key", () => {
    expect(ARCHIVOS.filter((_, i) => CONTENIDOS[i]?.includes(SERVICE_PUBLICA))).toEqual([]);
  });

  it("ningún módulo de cliente importa admin o env.server", () => {
    const infractores = ARCHIVOS.filter((_, i) => {
      const contenido = CONTENIDOS[i] ?? "";
      const esDeCliente = contenido.includes(DIRECTIVA_CLIENTE);
      return (
        esDeCliente &&
        (contenido.includes(IMPORTA_ADMIN) || contenido.includes(IMPORTA_ENV_SERVER))
      );
    });
    expect(infractores).toEqual([]);
  });

  it("admin.ts y env.server.ts declaran server-only", () => {
    for (const ruta of [join(SRC, "lib/supabase/admin.ts"), join(SRC, "lib/env.server.ts")]) {
      expect(readFileSync(ruta, "utf8")).toContain('import "server-only"');
    }
  });
});
