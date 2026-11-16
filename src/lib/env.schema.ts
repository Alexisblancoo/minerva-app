import { z } from "zod";

// Módulo puro: sin efectos, sin "server-only". Se puede importar sin .env.local.

// https obligatorio: la URL y la anon key viajan al navegador.
export const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url({ protocol: /^https$/ }),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
});

export const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

export type EnvSource = Record<string, string | undefined>;

function parseEnv<T>(schema: z.ZodType<T>, source: EnvSource): T {
  const result = schema.safeParse(source);
  if (result.success) {
    return result.data;
  }
  // Solo nombres de variables: el valor nunca aparece en el mensaje.
  const nombres = [
    ...new Set(result.error.issues.map((issue) => String(issue.path[0] ?? ""))),
  ].join(", ");
  throw new Error(`Variables de entorno faltantes o inválidas: ${nombres}`);
}

export function parsePublicEnv(source: EnvSource): PublicEnv {
  return parseEnv(publicEnvSchema, source);
}

export function parseServerEnv(source: EnvSource): ServerEnv {
  return parseEnv(serverEnvSchema, source);
}
