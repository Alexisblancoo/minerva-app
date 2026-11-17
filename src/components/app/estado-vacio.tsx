import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

type EstadoVacioProps = {
  icono: LucideIcon;
  titulo: string;
  descripcion: string;
};

export function EstadoVacio({
  icono: Icono,
  titulo,
  descripcion,
}: EstadoVacioProps) {
  return (
    <Card className="w-full max-w-md border-border shadow-none">
      <CardContent className="flex flex-col items-center gap-4 py-6 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-muted text-primary">
          <Icono className="size-6" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            {titulo}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {descripcion}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
