export function EsqueletoApp() {
  return (
    <>
      <header
        aria-hidden="true"
        className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background px-4 md:col-span-2 md:row-start-1 md:px-6"
      >
        <div className="h-5 w-36 animate-pulse rounded-md bg-muted" />
        <div className="h-11 w-11 animate-pulse rounded-lg bg-muted sm:w-36" />
      </header>

      <aside
        aria-hidden="true"
        className="hidden border-r border-border bg-background md:col-start-1 md:row-start-2 md:flex md:w-56 md:flex-col"
      >
        <div className="flex flex-col gap-1 p-3">
          <div className="h-11 w-full animate-pulse rounded-lg bg-muted" />
          <div className="h-11 w-full animate-pulse rounded-lg bg-muted" />
          <div className="h-11 w-full animate-pulse rounded-lg bg-muted" />
        </div>
      </aside>

      <div
        aria-hidden="true"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="grid h-16 grid-cols-3 gap-2 px-4 py-2">
          <div className="flex flex-col items-center justify-center gap-1.5">
            <div className="size-5 animate-pulse rounded bg-muted" />
            <div className="h-3 w-10 animate-pulse rounded bg-muted" />
          </div>
          <div className="flex flex-col items-center justify-center gap-1.5">
            <div className="size-5 animate-pulse rounded bg-muted" />
            <div className="h-3 w-10 animate-pulse rounded bg-muted" />
          </div>
          <div className="flex flex-col items-center justify-center gap-1.5">
            <div className="size-5 animate-pulse rounded bg-muted" />
            <div className="h-3 w-10 animate-pulse rounded bg-muted" />
          </div>
        </div>
      </div>
    </>
  );
}

export function EsqueletoPagina() {
  return (
    <main
      aria-label="Cargando contenido"
      className="flex flex-1 items-center justify-center p-4 md:p-8"
    >
      <div className="w-full max-w-md rounded-xl border border-border bg-card px-6 py-12">
        <div className="flex flex-col items-center gap-4">
          <div className="size-12 animate-pulse rounded-full bg-muted" />
          <div className="flex w-full flex-col items-center gap-2">
            <div className="h-6 w-40 animate-pulse rounded-md bg-muted" />
            <div className="h-4 w-64 max-w-full animate-pulse rounded-md bg-muted" />
          </div>
        </div>
      </div>
    </main>
  );
}
