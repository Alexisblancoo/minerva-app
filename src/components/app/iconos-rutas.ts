import {
  DoorOpen,
  LayoutDashboard,
  Settings,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { RutaApp } from "@/lib/auth/permisos";

export const ICONOS_RUTAS: Record<RutaApp["href"], LucideIcon> = {
  "/panel": LayoutDashboard,
  "/hoy": DoorOpen,
  "/socios": Users,
  "/pagos": Wallet,
  "/ajustes": Settings,
};
