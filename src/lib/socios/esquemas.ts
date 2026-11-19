import { z } from "zod";

export function normalizarTelefono(texto: string): string | null {
  const limpio = texto.replace(/[\s().-]/g, "");
  if (/^[67]\d{7}$/.test(limpio)) return `+591${limpio}`;
  if (/^591[67]\d{7}$/.test(limpio)) return `+${limpio}`;
  if (/^\+[1-9]\d{7,14}$/.test(limpio)) return limpio;
  return null;
}
const telefono = z.string().transform((v, ctx) => {
  const resultado = normalizarTelefono(v);
  if (!resultado) ctx.addIssue({ code: "custom", message: "Escribí un celular de 8 dígitos (ej. 70012345) o con código de país (+591...)." });
  return resultado ?? "";
});
export const esquemaSocio = z.object({
  nombreCompleto: z.string().trim().min(1, "Escribí el nombre.").max(120, "Usá hasta 120 caracteres."),
  telefono,
  documento: z.string().trim().max(20, "Usá hasta 20 caracteres.").transform(v => v || null),
});
export const esquemaBusqueda = z.object({ q: z.string().trim().max(60, "Usá hasta 60 caracteres.") });
export function limpiarBusqueda(q: string): string {
  return q.replace(/[^\p{L}\p{N} .'-]/gu, "").replace(/\s+/g, " ").trim();
}

export function sinAcentos(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/ñ/giu, "n")
    .toLowerCase();
}
