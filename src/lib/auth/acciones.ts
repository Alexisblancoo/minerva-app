"use server";

import { redirect } from "next/navigation";
import { autenticar } from "@/lib/auth/autenticar";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type EstadoLogin = { error: string | null };

export async function iniciarSesion(_estadoPrevio: EstadoLogin, formData: FormData): Promise<EstadoLogin> {
  const supabase = await createSupabaseServerClient();
  const resultado = await autenticar(supabase, { email: formData.get("email"), password: formData.get("password") });
  if (resultado.ok) redirect("/");
  const mensajes = {
    validacion: "Revisá el correo y la contraseña.",
    credenciales: "Correo o contraseña incorrectos.",
    servicio: "No pudimos conectar. Probá de nuevo.",
  } as const;
  return { error: mensajes[resultado.error] };
}

export async function cerrarSesion(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
