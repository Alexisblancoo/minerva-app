import { parsePublicEnv, type PublicEnv } from "@/lib/env.schema";

// Perezoso a propósito: importar el módulo no exige .env.local.
// Las variables se leen como literales para que Next las reemplace en el cliente.
export function getPublicEnv(): PublicEnv {
  return parsePublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
}
