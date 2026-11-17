import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cargarContexto } from "@/lib/auth/contexto-datos";
import { RUTAS, rutaInicio, type RutaApp } from "@/lib/auth/permisos";
import { crearFixtureHito1, type FixtureHito1, type UsuarioHito } from "./ayudas-hito-1";

const BASE_URL = process.env.MINERVA_BASE_URL;

let fixtureCreada: FixtureHito1 | undefined;

beforeAll(async () => {
  fixtureCreada = await crearFixtureHito1();
}, 120_000);

afterAll(async () => {
  await fixtureCreada?.cleanup();
}, 120_000);

function fixture(): FixtureHito1 {
  if (!fixtureCreada) throw new Error("La fixture del Hito 1 no está preparada");
  return fixtureCreada;
}

function tituloDe(href: RutaApp["href"]): string {
  const ruta = RUTAS.find((candidata) => candidata.href === href);
  if (!ruta) throw new Error(`No hay una ruta declarada para ${href}`);
  return ruta.titulo;
}

async function verificarAislamiento(
  usuarios: readonly UsuarioHito[],
  tenantPropio: string,
  tenantAjeno: string,
  nombreAjeno: string,
): Promise<void> {
  for (const usuario of usuarios) {
    const tenants = await usuario.client.from("tenants").select("id, nombre");
    expect(tenants.error, usuario.email).toBeNull();
    expect(tenants.data?.map((fila) => fila.id), usuario.email).toEqual([tenantPropio]);

    const membresias = await usuario.client.from("tenant_users").select("tenant_id, user_id");
    expect(membresias.error, usuario.email).toBeNull();
    const filas = membresias.data ?? [];
    expect(filas.length, usuario.email).toBeGreaterThan(0);
    expect(filas.every((fila) => fila.tenant_id === tenantPropio), usuario.email).toBe(true);
    expect(filas.some((fila) => fila.tenant_id === tenantAjeno), usuario.email).toBe(false);
    expect(filas.some((fila) => fila.user_id === usuario.userId), usuario.email).toBe(true);

    const intento = await usuario.client
      .from("tenants")
      .update({ nombre: "T11 intento de otro gimnasio" })
      .eq("id", tenantAjeno)
      .select("id");
    expect(intento.data ?? [], usuario.email).toHaveLength(0);

    const control = await fixture().admin.from("tenants").select("nombre").eq("id", tenantAjeno).single();
    expect(control.error, usuario.email).toBeNull();
    expect(control.data?.nombre, usuario.email).toBe(nombreAjeno);
  }
}

describe("Hito 1: datos reales en Supabase", () => {
  it("carga el contexto de los 4 usuarios con su gimnasio y su rol", async () => {
    const x = fixture();
    expect(x.usuarios).toHaveLength(4);
    for (const usuario of x.usuarios) {
      const contexto = await cargarContexto(usuario.client);
      if (contexto === null || contexto === "sin-membresia") {
        throw new Error(`Sin contexto para ${usuario.email}: ${String(contexto)}`);
      }
      expect(contexto.tenantId, usuario.email).toBe(usuario.tenantId);
      expect(contexto.tenantNombre, usuario.email).toBe(x.nombreDe(usuario.tenantId));
      expect(contexto.rol, usuario.email).toBe(usuario.rol);
      expect(contexto.usuario.id, usuario.email).toBe(usuario.userId);
    }
  });

  it("cada usuario de A solo ve filas de A y no puede modificar B", async () => {
    const x = fixture();
    await verificarAislamiento([x.duenoA, x.recepcionA], x.tenantA, x.tenantB, x.nombreDe(x.tenantB));
  });

  it("cada usuario de B solo ve filas de B y no puede modificar A", async () => {
    const x = fixture();
    await verificarAislamiento([x.duenoB, x.recepcionB], x.tenantB, x.tenantA, x.nombreDe(x.tenantA));
  });

  it("recepción de A no puede cambiar el nombre de su propio gimnasio", async () => {
    const x = fixture();
    const intento = await x.recepcionA.client
      .from("tenants")
      .update({ nombre: "T11 cambiado por recepción" })
      .eq("id", x.tenantA)
      .select("id");
    expect(intento.data ?? []).toHaveLength(0);
    const control = await x.admin.from("tenants").select("nombre").eq("id", x.tenantA).single();
    expect(control.error).toBeNull();
    expect(control.data?.nombre).toBe("T11 Gimnasio A");
  });
});

type RespuestaHttp = {
  status: number;
  location: string | null;
  html: string;
};

function baseUrl(): string {
  if (!BASE_URL) throw new Error("Falta MINERVA_BASE_URL");
  return BASE_URL;
}

async function pedir(path: string, cookie?: string): Promise<RespuestaHttp> {
  const response = await fetch(new URL(path, baseUrl()), {
    redirect: "manual",
    headers: cookie ? { cookie } : undefined,
  });
  return {
    status: response.status,
    location: response.headers.get("location"),
    html: await response.text(),
  };
}

function rutaDe(destino: string | null): string | null {
  if (!destino) return null;
  return new URL(destino, baseUrl()).pathname;
}

function destinoEnHtml(html: string): string | null {
  const meta = /<meta[^>]*http-equiv=["']refresh["'][^>]*>/i.exec(html);
  if (meta) {
    const contenido = /content=["'][^"']*url=([^"';\s]+)/i.exec(meta[0]);
    if (contenido?.[1]) return rutaDe(contenido[1]);
  }
  const barra = /NEXT_REDIRECT;(?:replace|push);([^;\\"'<>]+)/.exec(html);
  if (barra?.[1]) return rutaDe(barra[1]);
  const script = /location\.(?:href\s*=\s*|replace\(|assign\()["']([^"']+)["']/.exec(html);
  if (script?.[1]) return rutaDe(script[1]);
  return null;
}

function destinoFinal(respuesta: RespuestaHttp): string | null {
  if ([301, 302, 303, 307, 308].includes(respuesta.status)) return rutaDe(respuesta.location);
  if (respuesta.status !== 200) return null;
  return destinoEnHtml(respuesta.html);
}

describe.skipIf(!BASE_URL)("Hito 1: rutas con el servidor de Next corriendo", () => {
  it("sin sesión, /panel, /hoy y / responden 307 hacia /login", async () => {
    for (const path of ["/panel", "/hoy", "/"]) {
      const respuesta = await pedir(path);
      expect(respuesta.status, path).toBe(307);
      expect(rutaDe(respuesta.location), path).toBe("/login");
    }
  });

  it("recepción de A entra a /hoy, /socios y /pagos y ve sus títulos", async () => {
    const { recepcionA } = fixture();
    for (const href of ["/hoy", "/socios", "/pagos"] as const) {
      const respuesta = await pedir(href, recepcionA.cookieHeader);
      expect(respuesta.status, href).toBe(200);
      expect(respuesta.html, href).toContain(tituloDe(href));
    }
  });

  it("recepción de A no recibe el contenido de /panel ni de /ajustes", async () => {
    const { recepcionA } = fixture();
    const protegidas = [
      { href: "/panel", titulo: "Panel del gimnasio" },
      { href: "/ajustes", titulo: "Ajustes" },
    ] as const;
    for (const { href, titulo } of protegidas) {
      const respuesta = await pedir(href, recepcionA.cookieHeader);
      if (respuesta.status === 307) {
        expect(rutaDe(respuesta.location), href).toBe("/hoy");
      } else {
        expect(respuesta.status, href).toBe(200);
        expect(respuesta.html, href).not.toContain(titulo);
      }
    }
  });

  it("la raíz de recepción de A termina en /hoy", async () => {
    const { recepcionA } = fixture();
    const respuesta = await pedir("/", recepcionA.cookieHeader);
    expect(destinoFinal(respuesta)).toBe("/hoy");
  });

  it("dueño de A entra a /panel y /ajustes y ve sus títulos", async () => {
    const { duenoA } = fixture();
    for (const { href, titulo } of [
      { href: "/panel", titulo: "Panel del gimnasio" },
      { href: "/ajustes", titulo: "Ajustes" },
    ] as const) {
      const respuesta = await pedir(href, duenoA.cookieHeader);
      expect(respuesta.status, href).toBe(200);
      expect(respuesta.html, href).toContain(titulo);
    }
  });

  it("la raíz del dueño de A termina en /panel", async () => {
    const { duenoA } = fixture();
    const respuesta = await pedir("/", duenoA.cookieHeader);
    expect(destinoFinal(respuesta)).toBe("/panel");
  });

  it("el /hoy de recepción de A muestra su gimnasio y nunca el gimnasio B", async () => {
    const x = fixture();
    const respuesta = await pedir("/hoy", x.recepcionA.cookieHeader);
    expect(respuesta.status).toBe(200);
    expect(respuesta.html).toContain(x.nombreDe(x.tenantA));
    expect(respuesta.html).not.toContain(x.nombreDe(x.tenantB));
  });

  it("con sesión, /login redirige a la raíz", async () => {
    const { duenoA } = fixture();
    const respuesta = await pedir("/login", duenoA.cookieHeader);
    expect(respuesta.status).toBe(307);
    expect(rutaDe(respuesta.location)).toBe("/");
  });
});

// El inicio declarado por el sistema de permisos también debe sostener el
// escenario del plan: el dueño arranca en /panel y recepción en /hoy.
describe("Hito 1: inicio por rol", () => {
  it("rutaInicio coincide con lo que exige la prueba de rutas", () => {
    expect(rutaInicio("dueno")).toBe("/panel");
    expect(rutaInicio("recepcion")).toBe("/hoy");
  });
});
