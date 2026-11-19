"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { TonoEstado } from "@/lib/socios/estado";
import type { SocioPuerta } from "@/lib/socios/puerta";

const CLASE_TONO: Record<TonoEstado, string> = {
  ok: "text-estado-ok",
  aviso: "text-estado-aviso",
  vencido: "text-destructive",
  neutro: "text-muted-foreground",
};

type RespuestaBusqueda = {
  socios?: SocioPuerta[];
};

export function BuscadorPuerta() {
  const [texto, setTexto] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultados, setResultados] = useState<SocioPuerta[]>([]);
  const [consultaCompletada, setConsultaCompletada] = useState<string | null>(null);

  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const q = texto.trim();

  function cambiarTexto(nuevoTexto: string) {
    setTexto(nuevoTexto);
    if (nuevoTexto.trim().length < 2) {
      abortRef.current?.abort();
      abortRef.current = null;
      setBuscando(false);
      setError(null);
      setResultados([]);
      setConsultaCompletada(null);
    }
  }

  function limpiar() {
    cambiarTexto("");
    inputRef.current?.focus();
  }

  useEffect(() => {
    abortRef.current?.abort();
    abortRef.current = null;

    if (q.length < 2) {
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;

    const temporizador = window.setTimeout(async () => {
      setBuscando(true);
      setError(null);

      try {
        const res = await fetch(`/api/socios/buscar?q=${encodeURIComponent(q)}`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (res.status === 401) {
          router.replace("/login");
          return;
        }

        if (!res.ok) {
          setError("No pudimos buscar. Revisá la conexión.");
          setBuscando(false);
          return;
        }

        const datos = (await res.json()) as RespuestaBusqueda;
        if (controller.signal.aborted) return;

        setResultados(Array.isArray(datos.socios) ? datos.socios : []);
        setConsultaCompletada(q);
        setBuscando(false);
      } catch (err) {
        if (controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError("No pudimos buscar. Revisá la conexión.");
        setBuscando(false);
      }
    }, 200);

    return () => {
      window.clearTimeout(temporizador);
      controller.abort();
    };
  }, [q, router]);

  const unSoloResultado = resultados.length === 1 ? resultados[0] : null;
  const sinResultados =
    q.length >= 2 &&
    !buscando &&
    !error &&
    consultaCompletada === q &&
    resultados.length === 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Input
            ref={inputRef}
            type="search"
            value={texto}
            onChange={(e) => cambiarTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                limpiar();
              }
            }}
            autoFocus
            placeholder="Nombre o CI del socio"
            aria-label="Buscar socio"
            autoComplete="off"
            enterKeyHint="search"
            className="h-14 flex-1 text-lg md:text-lg"
          />
          {texto.length > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={limpiar}
              className="h-14 shrink-0 px-4"
            >
              Limpiar
            </Button>
          )}
        </div>
        <div aria-live="polite" className="min-h-4">
          {buscando && (
            <span className="rotulo text-muted-foreground">Buscando…</span>
          )}
        </div>
      </div>

      {q.length < 2 && (
        <p className="text-sm text-muted-foreground">
          Escribí al menos 2 letras del nombre o el CI.
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {error}
        </p>
      )}

      <div aria-live="polite" className="flex flex-col gap-4">
        {q.length >= 2 && consultaCompletada !== null && (
          <p className="sr-only">
            {resultados.length === 1
              ? "1 socio encontrado"
              : `${resultados.length} socios encontrados`}
          </p>
        )}

        {q.length >= 2 && unSoloResultado ? (
          <div className="flex flex-col gap-4 rounded-md border border-border bg-card p-4">
            <Link
              href={`/socios/${unSoloResultado.id}`}
              className="flex min-h-20 flex-col justify-between gap-3 rounded-sm transition-colors hover:bg-muted"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <span className="text-lg font-semibold text-foreground">
                  {unSoloResultado.nombreCompleto}
                </span>
                <span
                  className={`titular text-5xl ${CLASE_TONO[unSoloResultado.tono]}`}
                >
                  {unSoloResultado.etiqueta}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                {unSoloResultado.detalle}
                {unSoloResultado.documento
                  ? ` · CI ${unSoloResultado.documento}`
                  : ""}
              </p>
            </Link>
            <Button
              asChild
              size="lg"
              variant={unSoloResultado.tono === "ok" ? "outline" : "default"}
              className="w-full sm:w-auto sm:self-start"
            >
              <Link href={`/socios/${unSoloResultado.id}/pago`}>
                Registrar pago
              </Link>
            </Button>
          </div>
        ) : q.length >= 2 && resultados.length > 1 ? (
          <ul className="flex flex-col gap-3">
            {resultados.map((socio) => (
              <li key={socio.id}>
                <Link
                  href={`/socios/${socio.id}`}
                  className="flex min-h-20 items-center justify-between gap-4 rounded-md border border-border bg-card px-4 py-3 transition-colors hover:bg-muted"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-semibold text-foreground">
                      {socio.nombreCompleto}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {socio.detalle}
                      {socio.documento ? ` · CI ${socio.documento}` : ""}
                    </p>
                  </div>
                  <span
                    className={`titular shrink-0 text-right text-3xl ${CLASE_TONO[socio.tono]}`}
                  >
                    {socio.etiqueta}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}

        {sinResultados && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              No encontramos a «{q}». Probá con el CI o con otra parte del nombre.
            </p>
            <Button asChild variant="outline" className="self-start">
              <Link href="/socios/nuevo">Registrar socio nuevo</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
