import { FormularioLogin } from "@/app/login/formulario-login";
import { Trazo } from "@/components/app/trazo";
import Image from "next/image";

export default function LoginPage() {
  return (
    <main className="flex flex-1 flex-col md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <section className="grano flex flex-col justify-between gap-10 bg-foreground px-6 pt-10 pb-8 text-background md:min-h-dvh md:px-12 md:py-14">
        <div className="flex items-center gap-3">
          <Image src="/marca/isotipo-hueso.png" alt="Minerva" width={40} height={40} />
          <span className="rotulo text-background/70">Minerva</span>
        </div>
        <div className="flex flex-col gap-4">
          <p className="titular text-[13vw] md:text-[clamp(4rem,6.5vw,7.5rem)]">
            Mensualidades
            <br />
            cobradas.
          </p>
          <Trazo className="h-4 w-40 md:h-5 md:w-56" />
        </div>
      </section>
      <section className="flex flex-1 items-start justify-center px-6 pt-10 pb-14 md:items-center md:px-12">
        <FormularioLogin />
      </section>
    </main>
  );
}
