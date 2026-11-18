"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { estadoFormularioInicial, type EstadoFormulario } from "@/lib/datos/formulario";
import type { SocioResumen } from "@/lib/socios/datos";

type FormularioSocioProps = {
  socio?: Pick<SocioResumen, "nombreCompleto" | "telefono" | "documento">;
  accion: (prev: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>;
};

export function FormularioSocio({ socio, accion }: FormularioSocioProps) {
  const [estado, formAccion, pendiente] = useActionState(accion, estadoFormularioInicial);

  const [nombreCompleto, setNombreCompleto] = useState(socio?.nombreCompleto ?? "");
  const [telefono, setTelefono] = useState(socio?.telefono ?? "");
  const [documento, setDocumento] = useState(socio?.documento ?? "");

  return (
    <form action={formAccion} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="nombreCompleto">Nombre completo</Label>
        <Input
          id="nombreCompleto"
          name="nombreCompleto"
          type="text"
          autoComplete="off"
          maxLength={120}
          required
          value={nombreCompleto}
          onChange={(e) => setNombreCompleto(e.target.value)}
          aria-invalid={Boolean(estado.campos.nombreCompleto)}
          aria-describedby={estado.campos.nombreCompleto ? "error-nombreCompleto" : undefined}
        />
        {estado.campos.nombreCompleto && (
          <p id="error-nombreCompleto" className="text-sm font-semibold text-destructive">
            {estado.campos.nombreCompleto}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="telefono">Celular (WhatsApp)</Label>
        <Input
          id="telefono"
          name="telefono"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          required
          value={telefono}
          onChange={(e) => setTelefono(e.target.value)}
          aria-invalid={Boolean(estado.campos.telefono)}
          aria-describedby={estado.campos.telefono ? "error-telefono ayuda-telefono" : "ayuda-telefono"}
          className="tabular-nums"
        />
        <p id="ayuda-telefono" className="text-sm text-muted-foreground">
          Ej. 70012345
        </p>
        {estado.campos.telefono && (
          <p id="error-telefono" className="text-sm font-semibold text-destructive">
            {estado.campos.telefono}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="documento">CI (opcional)</Label>
        <Input
          id="documento"
          name="documento"
          type="text"
          autoComplete="off"
          maxLength={20}
          value={documento}
          onChange={(e) => setDocumento(e.target.value)}
          aria-invalid={Boolean(estado.campos.documento)}
          aria-describedby={estado.campos.documento ? "error-documento" : undefined}
          className="tabular-nums"
        />
        {estado.campos.documento && (
          <p id="error-documento" className="text-sm font-semibold text-destructive">
            {estado.campos.documento}
          </p>
        )}
      </div>

      {estado.error && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {estado.error}
        </p>
      )}

      <Button type="submit" size="lg" disabled={pendiente} className="mt-1 w-full sm:w-auto sm:self-start">
        {pendiente ? "Guardando…" : socio ? "Guardar cambios" : "Registrar socio"}
      </Button>
    </form>
  );
}
