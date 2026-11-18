import { MenuUsuario } from "@/components/app/menu-usuario";
import Image from "next/image";

type EncabezadoAppProps = {
  tenantNombre: string;
  email: string;
};

export function EncabezadoApp({ tenantNombre, email }: EncabezadoAppProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 bg-foreground px-4 text-background md:col-span-2 md:row-start-1 md:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Image src="/marca/isotipo-hueso.png" alt="Minerva" width={28} height={28} />
        <p className="titular truncate text-[1.75rem] leading-none">{tenantNombre}</p>
        <span className="rotulo hidden shrink-0 text-background/60 sm:inline">Minerva</span>
      </div>
      <MenuUsuario email={email} />
    </header>
  );
}
