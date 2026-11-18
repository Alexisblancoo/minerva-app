export function EsqueletoApp() {
  return (
    <>
      <header
        aria-hidden="true"
        className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 bg-foreground px-4 md:col-span-2 md:row-start-1 md:px-6"
      >
        <div className="h-6 w-36 animate-pulse rounded-sm bg-background/15" />
        <div className="h-8 w-11 animate-pulse rounded-md bg-background/15 sm:w-36" />
      </header>

      <aside
        aria-hidden="true"
        className="hidden border-r border-border bg-background md:col-start-1 md:row-start-2 md:flex md:w-56 md:flex-col"
      >
        <div className="flex flex-col gap-1 p-3">
          <div className="h-11 w-full animate-pulse rounded-md bg-muted" />
          <div className="h-11 w-full animate-pulse rounded-md bg-muted" />
          <div className="h-11 w-full animate-pulse rounded-md bg-muted" />
        </div>
      </aside>

      <div
        aria-hidden="true"
        className="fixed inset-x-0 bottom-0 z-30 h-[calc(4rem+env(safe-area-inset-bottom))] border-t border-border bg-background md:hidden"
      />
    </>
  );
}

export function EsqueletoPagina() {
  return (
    <main
      aria-label="Cargando contenido"
      className="flex flex-1 flex-col px-4 pt-8 pb-10 md:px-10 md:pt-12"
    >
      <div className="flex flex-col gap-5">
        <div className="h-14 w-56 max-w-full animate-pulse rounded-sm bg-muted md:h-20 md:w-80" />
        <div className="h-3.5 w-32 animate-pulse rounded-sm bg-muted" />
        <div className="h-4 w-64 max-w-full animate-pulse rounded-sm bg-muted" />
      </div>
    </main>
  );
}
