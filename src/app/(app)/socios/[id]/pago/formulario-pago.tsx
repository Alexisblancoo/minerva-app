"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { estadoFormularioInicial, type EstadoFormulario } from "@/lib/datos/formulario";
import { METODOS_PAGO } from "@/lib/pagos/esquemas";
import { describirDuracion, type Plan } from "@/lib/planes/datos";

type FormularioPagoProps = {
  planes: Plan[];
  accion: (prev: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>;
};

function formatearPrecioBs(precioBs: number): string {
  const numero = Number.isInteger(precioBs) ? String(precioBs) : precioBs.toFixed(2);
  return `${numero} Bs`;
}

export function FormularioPago({ planes, accion }: FormularioPagoProps) {
  const [estado, formAccion, pendiente] = useActionState(accion, estadoFormularioInicial);

  const planInicial = planes[0];
  const [planId, setPlanId] = useState(planInicial ? planInicial.id : "");
  const [montoBs, setMontoBs] = useState(planInicial ? String(planInicial.precioBs) : "");
  const [metodo, setMetodo] = useState<string>("efectivo");

  const elegirPlan = (plan: Plan) => {
    setPlanId(plan.id);
    setMontoBs(String(plan.precioBs));
  };

  return (
    <form action={formAccion} className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm leading-none font-medium text-foreground">
          Plan
        </legend>
        <div className="flex flex-col gap-2">
          {planes.map((plan) => {
            const seleccionado = planId === plan.id;
            return (
              <label
                key={plan.id}
                className={
                  seleccionado
                    ? "flex min-h-14 cursor-pointer has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring items-center justify-between gap-4 rounded-md border border-foreground bg-primary px-4 py-3 text-primary-foreground transition-colors"
                    : "flex min-h-14 cursor-pointer has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring items-center justify-between gap-4 rounded-md border border-border bg-card px-4 py-3 text-foreground transition-colors hover:bg-muted"
                }
              >
                <input
                  type="radio"
                  name="planId"
                  value={plan.id}
                  checked={seleccionado}
                  onChange={() => elegirPlan(plan)}
                  className="sr-only"
                />
                <span className="min-w-0">
                  <span className="block font-semibold">{plan.nombre}</span>
                  <span
                    className={
                      seleccionado
                        ? "block text-sm text-primary-foreground/80"
                        : "block text-sm text-muted-foreground"
                    }
                  >
                    {describirDuracion(plan)}
                  </span>
                </span>
                <span className="titular shrink-0 text-right text-2xl tabular-nums">
                  {formatearPrecioBs(plan.precioBs)}
                </span>
              </label>
            );
          })}
        </div>
        {estado.campos.planId && (
          <p className="text-sm font-semibold text-destructive">{estado.campos.planId}</p>
        )}
      </fieldset>

      <div className="flex flex-col gap-2">
        <Label htmlFor="montoBs">Monto</Label>
        <div className="relative">
          <Input
            id="montoBs"
            name="montoBs"
            type="text"
            inputMode="decimal"
            required
            value={montoBs}
            onChange={(e) => setMontoBs(e.target.value)}
            aria-invalid={Boolean(estado.campos.montoBs)}
            aria-describedby={estado.campos.montoBs ? "error-montoBs" : undefined}
            className="pr-12 tabular-nums"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm font-semibold text-muted-foreground"
          >
            Bs
          </span>
        </div>
        {estado.campos.montoBs && (
          <p id="error-montoBs" className="text-sm font-semibold text-destructive">
            {estado.campos.montoBs}
          </p>
        )}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm leading-none font-medium text-foreground">
          Método
        </legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {METODOS_PAGO.map((opcion) => {
            const seleccionado = metodo === opcion.valor;
            return (
              <label
                key={opcion.valor}
                className={
                  seleccionado
                    ? "flex min-h-11 cursor-pointer has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring items-center justify-center rounded-md border border-foreground bg-primary px-3 py-2 text-center text-sm font-semibold text-primary-foreground transition-colors"
                    : "flex min-h-11 cursor-pointer has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring items-center justify-center rounded-md border border-border bg-card px-3 py-2 text-center text-sm font-semibold text-foreground transition-colors hover:bg-muted"
                }
              >
                <input
                  type="radio"
                  name="metodo"
                  value={opcion.valor}
                  checked={seleccionado}
                  onChange={() => setMetodo(opcion.valor)}
                  className="sr-only"
                />
                <span>{opcion.etiqueta}</span>
              </label>
            );
          })}
        </div>
        {estado.campos.metodo && (
          <p className="text-sm font-semibold text-destructive">{estado.campos.metodo}</p>
        )}
      </fieldset>

      {estado.error && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {estado.error}
        </p>
      )}

      <Button type="submit" size="lg" disabled={pendiente} className="mt-1 w-full">
        {pendiente ? "Registrando…" : "Registrar pago"}
      </Button>
    </form>
  );
}
