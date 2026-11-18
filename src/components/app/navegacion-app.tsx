"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ICONOS_RUTAS } from "@/components/app/iconos-rutas";
import { puedeVer, RUTAS, type Rol } from "@/lib/auth/permisos";
import { cn } from "@/lib/utils";

type NavegacionAppProps = {
  rol: Rol;
};

export function NavegacionApp({ rol }: NavegacionAppProps) {
  const pathname = usePathname();
  const rutasVisibles = RUTAS.filter((ruta) => puedeVer(rol, ruta.href));
  const esActiva = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <aside className="hidden border-r border-border bg-background md:col-start-1 md:row-start-2 md:flex md:w-56 md:flex-col">
        <nav aria-label="Navegación lateral" className="sticky top-14 p-3">
          <ul className="flex flex-col gap-1">
            {rutasVisibles.map((ruta) => {
              const Icono = ICONOS_RUTAS[ruta.href];
              const activo = esActiva(ruta.href);
              return (
                <li key={ruta.href}>
                  <Link
                    href={ruta.href}
                    aria-current={activo ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-md px-3 text-[0.95rem] font-semibold transition-colors",
                      activo
                        ? "bg-foreground text-background"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <Icono className="size-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{ruta.titulo}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      <nav
        aria-label="Navegación inferior"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="grid h-16 auto-cols-fr grid-flow-col">
          {rutasVisibles.map((ruta) => {
            const Icono = ICONOS_RUTAS[ruta.href];
            const activo = esActiva(ruta.href);
            return (
              <li key={ruta.href} className="min-w-0">
                <Link
                  href={ruta.href}
                  aria-current={activo ? "page" : undefined}
                  className={cn(
                    "flex h-full min-h-11 flex-col items-center justify-center gap-1 px-1 text-[0.7rem] transition-colors",
                    activo ? "font-bold text-foreground" : "font-medium text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-12 items-center justify-center rounded-md transition-colors",
                      activo && "bg-foreground text-background",
                    )}
                  >
                    <Icono className="size-5 shrink-0" strokeWidth={activo ? 2.25 : 1.75} aria-hidden="true" />
                  </span>
                  <span className="max-w-full truncate">{ruta.titulo}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
