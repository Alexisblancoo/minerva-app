import { z } from "zod";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const monto = z.union([z.number(), z.string()]).transform((v, ctx) => {
  if (typeof v === "string" && !v.trim()) return undefined;
  const s = typeof v === "number" ? String(v) : v.trim().replace(",", ".");
  if (!/^-?\d+(?:\.\d{1,2})?$/.test(s)) { ctx.addIssue({ code: "custom", message: "Ingresá un monto válido con hasta 2 decimales." }); return undefined; }
  return Number(s);
});
export const METODOS_PAGO = [{ valor: "efectivo", etiqueta: "Efectivo" }, { valor: "qr", etiqueta: "QR" }, { valor: "transferencia", etiqueta: "Transferencia" }, { valor: "otro", etiqueta: "Otro" }] as const;
export const esquemaPago = z.object({ socioId: z.string().regex(UUID, "No lo encontramos."), planId: z.string().regex(UUID, "Elegí un plan."), metodo: z.enum(["efectivo", "qr", "transferencia", "otro"], { error: "Elegí cómo pagó." }), montoBs: monto.optional().refine(v => v === undefined || v >= 0, "El monto no puede ser negativo.") });
