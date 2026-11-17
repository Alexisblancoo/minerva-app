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

  return (
    <>
      <aside className="hidden border-r border-border bg-background md:col-start-1 md:row-start-2 md:flex md:w-56 md:flex-col">
        <nav aria-label="Navegación lateral" className="sticky top-14 p-3">
          <ul className="flex flex-col gap-1">
            {rutasVisibles.map((ruta) => {
              const Icono = ICONOS_RUTAS[ruta.href];
              const activo =
                pathname === ruta.href || pathname.startsWith(`${ruta.href}/`);

              return (
                <li key={ruta.href}>
                  <Link
                    href={ruta.href}
                    aria-current={activo ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      activo
                        ? "bg-primary text-primary-foreground"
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
            const activo =
              pathname === ruta.href || pathname.startsWith(`${ruta.href}/`);

            return (
              <li key={ruta.href} className="min-w-0">
                <Link
                  href={ruta.href}
                  aria-current={activo ? "page" : undefined}
                  className={cn(
                    "flex h-full min-h-11 flex-col items-center justify-center gap-1 px-1 text-xs transition-colors",
                    activo
                      ? "font-semibold text-primary"
                      : "font-medium text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icono
                    className="size-5 shrink-0"
                    strokeWidth={activo ? 2.25 : 1.75}
                    aria-hidden="true"
                  />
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
