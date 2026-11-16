import { diasEntre, sumarDuracion, type Duracion, type FechaISO } from "./fecha";

export function calcularVigencia(entrada: {
  hoy: FechaISO;
  vencimientoActual: FechaISO | null;
  duracion: Duracion;
}): { fechaInicio: FechaISO; fechaVencimiento: FechaISO } {
  const fechaInicio = entrada.vencimientoActual !== null && diasEntre(entrada.hoy, entrada.vencimientoActual) >= 0
    ? entrada.vencimientoActual
    : entrada.hoy;
  return { fechaInicio, fechaVencimiento: sumarDuracion(fechaInicio, entrada.duracion) };
}

export type EstadoSocio =
  | { estado: "sin_pago" }
  | { estado: "al_dia"; diasRestantes: number }
  | { estado: "vencido"; diasAtraso: number };

export function estadoDelSocio(entrada: {
  hoy: FechaISO;
  vencimiento: FechaISO | null;
}): EstadoSocio {
  if (entrada.vencimiento === null) {
    diasEntre(entrada.hoy, entrada.hoy);
    return { estado: "sin_pago" };
  }
  const diferencia = diasEntre(entrada.hoy, entrada.vencimiento);
  return diferencia >= 0
    ? { estado: "al_dia", diasRestantes: diferencia }
    : { estado: "vencido", diasAtraso: -diferencia };
}
