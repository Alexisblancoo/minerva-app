import { estadoDelSocio, type FechaISO } from "@/lib/vigencia";
export type TonoEstado = "ok" | "aviso" | "vencido" | "neutro";
export function describirEstado(hoy: FechaISO, vencimiento: FechaISO | null): { etiqueta: "Al día" | "Vence pronto" | "Vencido" | "Sin pago"; detalle: string; tono: TonoEstado } {
  const corto = (fecha: string) => { const [, m, d] = fecha.split("-"); return `${d}/${m}`; };
  const estado = estadoDelSocio({ hoy, vencimiento });
  if (estado.estado === "sin_pago") return { etiqueta: "Sin pago", detalle: "Todavía no registró pagos", tono: "neutro" };
  if (estado.estado === "vencido") return { etiqueta: "Vencido", detalle: `Venció hace ${estado.diasAtraso} ${estado.diasAtraso === 1 ? "día" : "días"}`, tono: "vencido" };
  if (estado.diasRestantes === 0) return { etiqueta: "Vence pronto", detalle: "Vence hoy", tono: "aviso" };
  if (estado.diasRestantes <= 7) return { etiqueta: "Vence pronto", detalle: `Vence en ${estado.diasRestantes} ${estado.diasRestantes === 1 ? "día" : "días"} (${corto(vencimiento ?? hoy)})`, tono: "aviso" };
  return { etiqueta: "Al día", detalle: `Vence el ${corto(vencimiento ?? hoy)}`, tono: "ok" };
}
