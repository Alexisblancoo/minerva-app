export type FechaISO = string;
export type Duracion = { unidad: "dias" | "meses"; cantidad: number };

const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

export function esFechaISO(valor: string): valor is FechaISO {
  if (!FORMATO_FECHA.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00.000Z`);
  return Number.isFinite(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

function validarFecha(fecha: string): asserts fecha is FechaISO {
  if (!esFechaISO(fecha)) throw new RangeError("La fecha debe ser válida y tener formato AAAA-MM-DD.");
}

export function hoyEnLaPaz(ahora: Date): FechaISO {
  if (!Number.isFinite(ahora.getTime())) throw new RangeError("La fecha y hora proporcionadas no son válidas.");
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/La_Paz",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(ahora);
  const obtener = (tipo: "year" | "month" | "day") => partes.find((parte) => parte.type === tipo)?.value;
  const fecha = `${obtener("year")}-${obtener("month")}-${obtener("day")}`;
  validarFecha(fecha);
  return fecha;
}

function validarDuracion(d: Duracion): void {
  if ((d.unidad !== "dias" && d.unidad !== "meses") || !Number.isInteger(d.cantidad) || d.cantidad <= 0) {
    throw new RangeError("La duración debe tener una unidad válida y una cantidad entera mayor que cero.");
  }
}

function fechaUTC(fecha: FechaISO): Date {
  validarFecha(fecha);
  return new Date(`${fecha}T00:00:00.000Z`);
}

export function sumarDuracion(fecha: FechaISO, d: Duracion): FechaISO {
  const resultado = fechaUTC(fecha);
  validarDuracion(d);
  if (d.unidad === "dias") {
    resultado.setUTCDate(resultado.getUTCDate() + d.cantidad);
  } else {
    const diaOriginal = resultado.getUTCDate();
    resultado.setUTCDate(1);
    resultado.setUTCMonth(resultado.getUTCMonth() + d.cantidad);
    const ultimoDia = new Date(Date.UTC(resultado.getUTCFullYear(), resultado.getUTCMonth() + 1, 0)).getUTCDate();
    resultado.setUTCDate(Math.min(diaOriginal, ultimoDia));
  }
  return resultado.toISOString().slice(0, 10);
}

export function diasEntre(desde: FechaISO, hasta: FechaISO): number {
  const milisegundosPorDia = 86_400_000;
  return (fechaUTC(hasta).getTime() - fechaUTC(desde).getTime()) / milisegundosPorDia;
}
