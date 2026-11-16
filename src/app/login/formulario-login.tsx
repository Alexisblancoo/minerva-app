"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { iniciarSesion, type EstadoLogin } from "@/lib/auth/acciones";

const estadoInicial: EstadoLogin = { error: null };

export function FormularioLogin() {
  const [estado, accion, pendiente] = useActionState(iniciarSesion, estadoInicial);
  return (
    <Card className="w-full max-w-sm">
      <CardHeader><CardTitle className="text-2xl">Entrar a Minerva</CardTitle></CardHeader>
      <CardContent>
        <form action={accion} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2"><Label htmlFor="email">Correo</Label><Input id="email" name="email" type="email" autoComplete="email" required /></div>
          <div className="flex flex-col gap-2"><Label htmlFor="password">Contraseña</Label><Input id="password" name="password" type="password" autoComplete="current-password" required /></div>
          {estado.error && <p role="alert" className="text-destructive text-sm">{estado.error}</p>}
          <Button type="submit" disabled={pendiente}>{pendiente ? "Entrando…" : "Entrar"}</Button>
        </form>
      </CardContent>
    </Card>
  );
}
