"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { estadoFormularioInicial, type EstadoFormulario } from "@/lib/datos/formulario";
import type { Plan } from "@/lib/planes/datos";

type FormularioPlanProps = {
  plan?: Plan;
  accion: (prev: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>;
};

export function FormularioPlan({ plan, accion }: FormularioPlanProps) {
  const [estado, formAccion, pendiente] = useActionState(accion, estadoFormularioInicial);

  const [nombre, setNombre] = useState(plan?.nombre ?? "");
  const [duracionCantidad, setDuracionCantidad] = useState(
    plan ? String(plan.duracionCantidad) : "",
  );
  const [duracionUnidad, setDuracionUnidad] = useState<"dias" | "meses">(
    plan?.duracionUnidad ?? "meses",
  );
  const [precioBs, setPrecioBs] = useState(plan ? String(plan.precioBs) : "");

  return (
    <form action={formAccion} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="nombre">Nombre</Label>
        <Input
          id="nombre"
          name="nombre"
          type="text"
          maxLength={60}
          required
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          aria-invalid={Boolean(estado.campos.nombre)}
          aria-describedby={estado.campos.nombre ? "error-nombre" : undefined}
          placeholder="Ej. Mensual"
        />
        {estado.campos.nombre && (
          <p id="error-nombre" className="text-sm font-semibold text-destructive">{estado.campos.nombre}</p>
        )}
      </div>

      <div className="grid grid-cols-[1fr_8.5rem] items-start gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="duracionCantidad">Duración</Label>
          <Input
            id="duracionCantidad"
            name="duracionCantidad"
            type="text"
            inputMode="numeric"
            required
            value={duracionCantidad}
            onChange={(e) => setDuracionCantidad(e.target.value)}
            aria-invalid={Boolean(estado.campos.duracionCantidad)}
            aria-describedby={estado.campos.duracionCantidad ? "error-duracionCantidad" : undefined}
            placeholder="1"
            className="tabular-nums"
          />
          {estado.campos.duracionCantidad && (
            <p id="error-duracionCantidad" className="text-sm font-semibold text-destructive">
              {estado.campos.duracionCantidad}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="duracionUnidad">Unidad</Label>
          <select
            id="duracionUnidad"
            name="duracionUnidad"
            value={duracionUnidad}
            onChange={(e) => setDuracionUnidad(e.target.value as "dias" | "meses")}
            aria-invalid={Boolean(estado.campos.duracionUnidad)}
            aria-describedby={estado.campos.duracionUnidad ? "error-duracionUnidad" : undefined}
            className="border-input focus-visible:border-ring focus-visible:ring-ring/50 flex h-11 w-full min-w-0 rounded-md border bg-card px-3 py-1 text-base text-foreground transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50 md:text-sm"
          >
            <option value="dias">días</option>
            <option value="meses">meses</option>
          </select>
          {estado.campos.duracionUnidad && (
            <p id="error-duracionUnidad" className="text-sm font-semibold text-destructive">
              {estado.campos.duracionUnidad}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="precioBs">Precio</Label>
        <div className="relative">
          <Input
            id="precioBs"
            name="precioBs"
            type="text"
            inputMode="decimal"
            required
            value={precioBs}
            onChange={(e) => setPrecioBs(e.target.value)}
            aria-invalid={Boolean(estado.campos.precioBs)}
            aria-describedby={estado.campos.precioBs ? "error-precioBs" : undefined}
            placeholder="200"
            className="pr-12 tabular-nums"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm font-semibold text-muted-foreground"
          >
            Bs
          </span>
        </div>
        {estado.campos.precioBs && (
          <p id="error-precioBs" className="text-sm font-semibold text-destructive">{estado.campos.precioBs}</p>
        )}
      </div>

      {estado.error && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {estado.error}
        </p>
      )}

      <Button type="submit" size="lg" disabled={pendiente} className="mt-1 w-full sm:w-auto sm:self-start">
        {pendiente ? "Guardando…" : plan ? "Guardar cambios" : "Crear plan"}
      </Button>
    </form>
  );
}
