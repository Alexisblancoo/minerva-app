import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { SwRegister } from "@/components/sw-register";
import "./globals.css";

// Una sola familia variable: el eje de ancho va de ultracondensada (titulares)
// a expandida (rótulos). Ver DESIGN.md.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Minerva",
  description: "Gestión para gimnasios",
  appleWebApp: {
    capable: true,
    title: "Minerva",
    statusBarStyle: "default",
  },
  icons: {
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#131110",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="es"
      className={`${archivo.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <SwRegister />
      </body>
    </html>
  );
}
