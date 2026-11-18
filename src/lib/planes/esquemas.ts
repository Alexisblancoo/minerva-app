import { z } from "zod";
const precio = z.union([z.number(), z.string()]).transform((v, ctx) => {
  const texto = typeof v === "number" ? String(v) : v.trim().replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(texto)) { ctx.addIssue({ code: "custom", message: "Ingresá un precio válido con hasta 2 decimales." }); return 0; }
  const n = Number(texto);
  if (n > 99999999.99) ctx.addIssue({ code: "custom", message: "El precio supera el máximo permitido." });
  return n;
});
export const esquemaPlan = z.object({
  nombre: z.string().trim().min(1, "Escribí el nombre del plan.").max(60),
  duracionUnidad: z.enum(["dias", "meses"]),
  duracionCantidad: z.union([z.number(), z.string().regex(/^\d+$/, "Ingresá una cantidad válida.").transform(Number)]).pipe(z.number().int().min(1).max(366)),
  precioBs: precio,
});
