import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { proxy, config } from "@/proxy";

describe("proxy de sesión", () => {
  it.each(["/panel", "/login", "/sin-acceso"])("procesa %s sin cookies", async (path) => {
    const response = await proxy(new NextRequest(`http://localhost${path}`));
    if (path === "/panel") {
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toBe("http://localhost/login");
    } else {
      expect(response.status).toBe(200);
    }
  });

  it("no redirige las rutas /api/ sin sesión: las deja responder 401", async () => {
    const response = await proxy(new NextRequest("http://localhost/api/socios/buscar?q=ma"));
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it("excluye los recursos de PWA y estáticos del matcher", () => {
    const matcher = config.matcher[0];
    if (!matcher) throw new Error("Falta el matcher");
    // El matcher es una expresión de path-to-regexp que también es una
    // expresión regular válida: se prueba la configuración real, no una copia.
    const coincide = (path: string) => new RegExp(`^${matcher}$`).test(path);
    for (const path of ["/sw.js", "/manifest.webmanifest", "/icons/icon-192.png", "/favicon.ico", "/_next/static/chunk.js"]) expect(coincide(path), path).toBe(false);
    for (const path of ["/panel", "/hoy", "/login", "/"]) expect(coincide(path), path).toBe(true);
  });
});
