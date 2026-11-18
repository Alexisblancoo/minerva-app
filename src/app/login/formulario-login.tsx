"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { iniciarSesion, type EstadoLogin } from "@/lib/auth/acciones";

const estadoInicial: EstadoLogin = { error: null };

export function FormularioLogin() {
  const [estado, accion, pendiente] = useActionState(iniciarSesion, estadoInicial);
  return (
    <div className="flex w-full max-w-sm flex-col gap-7">
      <h1 className="titular text-5xl">Entrar a Minerva</h1>
      <form action={accion} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Correo</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Contraseña</Label>
          <Input id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        {estado.error && (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {estado.error}
          </p>
        )}
        <Button type="submit" size="lg" disabled={pendiente} className="mt-1 w-full">
          {pendiente ? "Entrando…" : "Entrar"}
        </Button>
      </form>
    </div>
  );
}
