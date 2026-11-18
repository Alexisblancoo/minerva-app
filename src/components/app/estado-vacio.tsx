import type { LucideIcon } from "lucide-react";
import { Trazo } from "@/components/app/trazo";

type EstadoVacioProps = {
  icono: LucideIcon;
  titulo: string;
  descripcion: string;
};

/**
 * Pantalla vacía de una sección: el título como titular de afiche, el trazo
 * bermellón debajo y una línea que dice qué va a haber acá. Sin tarjeta.
 */
export function EstadoVacio({ icono: Icono, titulo, descripcion }: EstadoVacioProps) {
  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <h1 className="titular text-[clamp(3rem,14vw,5.5rem)] text-foreground">{titulo}</h1>
        <Trazo className="h-3.5 w-32" />
      </div>
      <p className="flex max-w-[34ch] items-start gap-3 text-base leading-relaxed text-muted-foreground">
        <Icono className="mt-1 size-4 shrink-0 text-foreground" aria-hidden="true" />
        <span>{descripcion}</span>
      </p>
    </section>
  );
}
