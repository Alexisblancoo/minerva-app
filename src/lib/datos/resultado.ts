export type ErrorDatos = "validacion" | "permiso" | "no_encontrado" | "duplicado" | "servicio";
export type Resultado<T> =
  | { ok: true; datos: T }
  | { ok: false; error: ErrorDatos; campos?: Partial<Record<string, string>> };
