import { hoyEnLaPaz } from "@/lib/vigencia";
import { METODOS_PAGO } from "./esquemas";

export type FilaExportable = {
  paidAt: string;
  socioNombre: string;
  documento: string | null;
  planNombre: string;
  montoBs: number;
  metodo: string;
  fechaInicio: string;
  fechaVencimiento: string;
};

export function rangoDelMes(mes: string): { desdeUtc: string; hastaUtc: string } {
  const coincidencia = /^(\d{4})-(\d{2})$/.exec(mes);
  const anio = Number(coincidencia?.[1]);
  const numeroMes = Number(coincidencia?.[2]);
  if (!coincidencia || anio < 1 || numeroMes < 1 || numeroMes > 12) {
    throw new RangeError("El mes debe tener formato AAAA-MM válido.");
  }
  const siguiente = new Date(Date.UTC(anio, numeroMes, 1, 4));
  return {
    desdeUtc: `${mes}-01T04:00:00.000Z`,
    hastaUtc: siguiente.toISOString().replace(/\.\d{3}Z$/, ".000Z"),
  };
}

export function mesActualEnLaPaz(ahora: Date): string {
  return hoyEnLaPaz(ahora).slice(0, 7);
}

export function celdaSegura(valor: string): string {
  const protegido = /^[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor;
  return /[;"\r\n]/.test(protegido)
    ? `"${protegido.replace(/"/g, '""')}"`
    : protegido;
}

function fechaHoraBolivia(valor: string): string {
  const fecha = new Date(valor);
  return new Intl.DateTimeFormat("es-BO", {
    timeZone: "America/La_Paz", day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(fecha).replace(",", "");
}

function fechaBolivia(valor: string): string {
  const [anio, mes, dia] = valor.split("-");
  return `${dia}/${mes}/${anio}`;
}

function decimal(monto: number): string {
  return monto.toFixed(2).replace(".", ",");
}

export function armarCsvPagos(filas: FilaExportable[], mes: string): string {
  rangoDelMes(mes);
  const ordenadas = [...filas].sort((a, b) => a.paidAt.localeCompare(b.paidAt));
  const etiquetas = new Map<string, string>(METODOS_PAGO.map(({ valor, etiqueta }) => [valor, etiqueta]));
  const encabezado = ["Fecha de pago", "Socio", "CI", "Plan", "Monto (Bs)", "Método", "Desde", "Hasta"];
  const lineas = [encabezado.map(celdaSegura).join(";")];
  for (const fila of ordenadas) {
    const celdas = [
      fechaHoraBolivia(fila.paidAt), fila.socioNombre, fila.documento ?? "", fila.planNombre,
      decimal(fila.montoBs), etiquetas.get(fila.metodo) ?? fila.metodo,
      fechaBolivia(fila.fechaInicio), fechaBolivia(fila.fechaVencimiento),
    ];
    lineas.push(celdas.map(celdaSegura).join(";"));
  }
  const total = ordenadas.reduce((suma, fila) => suma + fila.montoBs, 0);
  lineas.push("");
  lineas.push(["Total", `${ordenadas.length} ${ordenadas.length === 1 ? "pago" : "pagos"}`, "", "", decimal(total), "", "", ""].map(celdaSegura).join(";"));
  return `\uFEFF${lineas.join("\r\n")}`;
}
