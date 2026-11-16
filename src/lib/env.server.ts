import "server-only";
import { parseServerEnv, type ServerEnv } from "@/lib/env.schema";

// Perezoso a propósito: importar el módulo no exige .env.local.
export function getServerEnv(): ServerEnv {
  return parseServerEnv(process.env);
}
