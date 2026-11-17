import { MenuUsuario } from "@/components/app/menu-usuario";

type EncabezadoAppProps = {
  tenantNombre: string;
  email: string;
};

export function EncabezadoApp({ tenantNombre, email }: EncabezadoAppProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background px-4 md:col-span-2 md:row-start-1 md:px-6">
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-semibold tracking-tight text-foreground">
          {tenantNombre}
        </p>
      </div>
      <MenuUsuario email={email} />
    </header>
  );
}
