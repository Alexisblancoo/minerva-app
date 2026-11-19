import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/supabase/database.types";
import { getPublicEnv } from "@/lib/env";

export async function proxy(request: NextRequest) {
  const response = NextResponse.next({ request });
  let headersAntiCache: Record<string, string> = {};
  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY } = getPublicEnv();
  const supabase = createServerClient<Database>(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value, options } of cookiesToSet) {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        }
        headersAntiCache = { ...headersAntiCache, ...headers };
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
      },
    },
  });
  const { data } = await supabase.auth.getUser();
  const pathname = request.nextUrl.pathname;
  const publico = pathname === "/login" || pathname === "/sin-acceso";
  let destino: URL | null = null;
  // Las rutas /api/ renuevan la sesión pero no se redirigen: cada una
  // responde 401 en JSON (una redirección le daría HTML al fetch).
  const esApi = pathname.startsWith("/api/");
  if (!data.user && !publico && !esApi) destino = new URL("/login", request.url);
  if (data.user && pathname === "/login") destino = new URL("/", request.url);
  if (!destino) return response;

  const redireccion = NextResponse.redirect(destino);
  for (const cookie of response.cookies.getAll()) redireccion.cookies.set(cookie);
  // Solo los headers anti-caché de Supabase: copiar todos arrastraría
  // headers internos de NextResponse.next() a la redirección.
  for (const [name, value] of Object.entries(headersAntiCache)) redireccion.headers.set(name, value);
  return redireccion;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|manifest\\.webmanifest|sw\\.js|icons/|.*\\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico)$).*)"],
};
