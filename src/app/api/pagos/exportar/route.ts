import { NextResponse } from "next/server";
import { z } from "zod";
import { getContexto } from "@/lib/auth/contexto";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { listarPagosDelMes } from "@/lib/pagos/datos";
import { armarCsvPagos, mesActualEnLaPaz, rangoDelMes } from "@/lib/pagos/exportar";

const esquemaQuery = z.object({ mes: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional() });

export async function GET(request: Request): Promise<Response> {
  const contexto = await getContexto();
  if (!contexto) return NextResponse.json({ error: "sesion" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  if (contexto === "sin-membresia" || contexto.rol !== "dueno") return NextResponse.json({ error: "permiso" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  const parsed = esquemaQuery.safeParse({ mes: new URL(request.url).searchParams.get("mes") ?? undefined });
  if (!parsed.success) return NextResponse.json({ error: "mes" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  const mes = parsed.data.mes ?? mesActualEnLaPaz(new Date());
  try {
    rangoDelMes(mes);
  } catch {
    return NextResponse.json({ error: "mes" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  const supabase = await createSupabaseServerClient();
  const resultado = await listarPagosDelMes(supabase, mes);
  if (!resultado.ok) return NextResponse.json({ error: "servicio" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  return new Response(armarCsvPagos(resultado.datos, mes), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="minerva-pagos-${mes}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
