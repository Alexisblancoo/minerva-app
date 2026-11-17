export type Rol = "dueno" | "recepcion";

export type RutaApp = {
  href: "/panel" | "/hoy" | "/socios" | "/pagos" | "/ajustes";
  titulo: string;
  roles: readonly Rol[];
};

export const RUTAS: readonly RutaApp[] = [
  { href: "/panel", titulo: "Panel", roles: ["dueno"] },
  { href: "/hoy", titulo: "Hoy", roles: ["dueno", "recepcion"] },
  { href: "/socios", titulo: "Socios", roles: ["dueno", "recepcion"] },
  { href: "/pagos", titulo: "Pagos", roles: ["dueno", "recepcion"] },
  { href: "/ajustes", titulo: "Ajustes", roles: ["dueno"] },
];

export function puedeVer(rol: Rol, href: string): boolean {
  return RUTAS.find((ruta) => ruta.href === href)?.roles.includes(rol) ?? false;
}

export function rutaInicio(rol: Rol): "/panel" | "/hoy" {
  return rol === "dueno" ? "/panel" : "/hoy";
}

export type Membresia = { tenantId: string; tenantNombre: string; rol: Rol; creadaEn: string };

export function elegirMembresia(membresias: readonly Membresia[]): Membresia | null {
  return [...membresias].sort((a, b) => a.creadaEn.localeCompare(b.creadaEn))[0] ?? null;
}
