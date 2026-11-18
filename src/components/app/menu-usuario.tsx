"use client";

import { useEffect, useRef } from "react";
import { ChevronDown, LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cerrarSesion } from "@/lib/auth/acciones";

type MenuUsuarioProps = {
  email: string;
};

export function MenuUsuario({ email }: MenuUsuarioProps) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function cerrarSiCorresponde(evento: PointerEvent) {
      const elemento = detailsRef.current;
      if (!elemento?.open) return;
      if (evento.target instanceof Node && !elemento.contains(evento.target)) {
        elemento.open = false;
      }
    }

    function cerrarConEscape(evento: KeyboardEvent) {
      const elemento = detailsRef.current;
      if (evento.key === "Escape" && elemento?.open) {
        elemento.open = false;
      }
    }

    document.addEventListener("pointerdown", cerrarSiCorresponde);
    document.addEventListener("keydown", cerrarConEscape);
    return () => {
      document.removeEventListener("pointerdown", cerrarSiCorresponde);
      document.removeEventListener("keydown", cerrarConEscape);
    };
  }, []);

  return (
    <details ref={detailsRef} className="group relative shrink-0">
      <summary
        aria-label={`Cuenta (${email})`}
        className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center gap-2 rounded-md px-2.5 text-sm font-medium text-background transition-colors select-none hover:bg-background/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background [&::-webkit-details-marker]:hidden"
      >
        <User className="size-4 shrink-0 text-background/70" aria-hidden="true" />
        <span className="hidden max-w-48 truncate sm:inline">{email}</span>
        <ChevronDown
          className="size-4 shrink-0 text-background/70 transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>

      <div className="absolute right-0 z-40 mt-1.5 w-64 max-w-[calc(100vw-2rem)] rounded-md border border-border bg-popover p-1.5 text-popover-foreground shadow-[0_8px_24px_-12px_oklch(0.18_0.004_60/0.35)]">
        <div className="border-b border-border px-2.5 py-2">
          <p className="rotulo text-muted-foreground">Cuenta</p>
          <p className="truncate text-sm font-medium text-foreground" title={email}>
            {email}
          </p>
        </div>
        <form action={cerrarSesion} className="pt-1">
          <Button
            type="submit"
            variant="ghost"
            className="min-h-11 w-full justify-start gap-2 px-2.5 text-sm font-medium"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Cerrar sesión
          </Button>
        </form>
      </div>
    </details>
  );
}
