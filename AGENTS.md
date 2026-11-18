# Reglas para agentes de minerva-app
Minerva: SaaS multi-tenant para gimnasios (Bolivia). Estas reglas
valen para todo agente que trabaje en este repo.

## Stack (decidido, no se discute)
- Next.js App Router + TypeScript estricto (CERO `any`) + Tailwind
  + shadcn/ui, mobile-first, PWA.
- Supabase (PostgreSQL + Auth + RLS). Cliente oficial con tipos
  generados. Migraciones SQL versionadas en supabase/migrations.
- Zod valida TODA entrada del servidor (body, query, params) y los
  formularios.
- Zona horaria: persistir en UTC (timestamptz); lógica de vigencias
  y reportes en America/La_Paz. Fechas de vigencia son `date`.
- Gestor de paquetes: npm.

## Seguridad
- Nunca escribas claves, tokens ni contraseñas en ningún archivo
  versionado. Van en .env.local (lo carga el dueño a mano).
- SUPABASE_SERVICE_ROLE_KEY solo en rutas de servidor de sistema
  (cron, webhooks, admin), nunca en componentes cliente ni con
  prefijo NEXT_PUBLIC_.
- Toda tabla de negocio lleva tenant_id y RLS activo. La autorización
  por rol (dueno / recepcion) se verifica también en el servidor.

## Flujo de trabajo
- Una tarea = un agente = una rama `tarea/NN-nombre`. No toques
  archivos fuera del alcance de tu orden.
- Nada entra a main sin revisión del director técnico.
- Antes de entregar corré: `npm run typecheck`, `npm run lint`,
  `npm run test`. Los tres deben pasar.
- Zona crítica (migraciones SQL, RLS, login, cálculo de
  vencimientos, cron, webhook): pruebas obligatorias.
- Commits chicos, mensaje en español e imperativo. No hagas push ni
  merge a main.
- Si algo de la orden es ambiguo o imposible, no improvises:
  anotalo en "qué no pudiste hacer" de la entrega.

## Identidad visual
- Antes de crear o tocar cualquier pantalla o componente, leé DESIGN.md
  (mundo "afiche de velada") y PRODUCT.md.
- Solo tokens del tema (bg-background, text-foreground, bg-foreground,
  text-muted-foreground, text-marca, text-destructive, border-border...).
  PROHIBIDO usar colores sueltos de Tailwind (bg-blue-500, text-red-600).
- Títulos y datos que deciden con la clase `titular`; etiquetas de marca
  con `rotulo`. Nada de kickers arriba de los títulos.
- Todo lo tocable mide 44 px o más. El estado del socio va escrito con
  palabras, nunca solo con color.
- Grano (`grano`) y trazo bermellón (`Trazo`) solo en marca y estados
  vacíos, nunca en pantallas de trabajo.
