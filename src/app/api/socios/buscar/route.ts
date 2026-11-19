import { NextResponse } from "next/server";
import { z } from "zod";
import { getContexto } from "@/lib/auth/contexto";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buscarSocios } from "@/lib/socios/datos";
import { aSocioPuerta } from "@/lib/socios/puerta";
import { hoyEnLaPaz } from "@/lib/vigencia";

const esquemaQuery = z.object({ q: z.string().trim().max(60).default("") });

export async function GET(request: Request): Promise<Response> {
  const contexto = await getContexto();
  if (!contexto) return NextResponse.json({ error: "sesion" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  if (contexto === "sin-membresia") return NextResponse.json({ error: "permiso" }, { status: 403, headers: { "Cache-Control": "no-store" } });

  const parsed = esquemaQuery.safeParse({ q: new URL(request.url).searchParams.get("q") ?? "" });
  if (!parsed.success) return NextResponse.json({ error: "servicio" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  if (parsed.data.q.length < 2) return NextResponse.json({ socios: [] }, { headers: { "Cache-Control": "no-store" } });

  const supabase = await createSupabaseServerClient();
  const resultado = await buscarSocios(supabase, { q: parsed.data.q, limite: 8 });
  if (!resultado.ok) return NextResponse.json({ error: "servicio" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  const hoy = hoyEnLaPaz(new Date());
  const socios = resultado.datos.map((socio) => aSocioPuerta(socio, hoy));
  return NextResponse.json({ socios }, { headers: { "Cache-Control": "no-store" } });
}
