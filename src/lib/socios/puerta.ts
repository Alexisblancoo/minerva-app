import { describirEstado, type TonoEstado } from "./estado";
import type { FechaISO } from "@/lib/vigencia";
import type { SocioResumen } from "./datos";

export type SocioPuerta = {
  id: string;
  nombreCompleto: string;
  documento: string | null;
  etiqueta: string;
  detalle: string;
  tono: TonoEstado;
};

export function aSocioPuerta(socio: SocioResumen, hoy: FechaISO): SocioPuerta {
  const estado = describirEstado(hoy, socio.fechaVencimiento);
  return {
    id: socio.id,
    nombreCompleto: socio.nombreCompleto,
    documento: socio.documento,
    etiqueta: estado.etiqueta,
    detalle: estado.detalle,
    tono: estado.tono,
  };
}
