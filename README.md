<div align="center">

# Minerva

**Control de socios y mensualidades para gimnasios de Bolivia.**

Quién está al día, quién venció y cuánto entró este mes, en el celular de la recepción.

[![CI](https://github.com/Alexisblancoo/minerva-app/actions/workflows/ci.yml/badge.svg)](https://github.com/Alexisblancoo/minerva-app/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-estricto-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3ECF8E?logo=supabase&logoColor=white)

</div>

---

## Qué es

Minerva es un SaaS multi-tenant: cada gimnasio ve solo sus datos, y dentro de cada gimnasio hay dos roles.

| Rol | Qué hace |
| --- | --- |
| **Dueño** | Administra planes y precios, ve ingresos y quién debe. |
| **Recepción** | Registra socios y pagos, y controla la puerta. No ve los ingresos del gimnasio. |

### Estado

En construcción: **Hito 1** (base multi-tenant, login y seguridad).

| Listo | Pendiente en el Hito 1 |
| --- | --- |
| Next.js + shadcn/ui, PWA instalable, guardas por rol y proxy de sesión | |
| Variables de entorno validadas y clientes de Supabase | Verificación final del hito |
| Tablas `tenants` y `tenant_users` con RLS, revisadas por un segundo agente | |
| Login con correo y contraseña | |
| Alta de gimnasios y gimnasio de demostración | |
| Cálculo de vigencias en hora de Bolivia | |
| Integración continua en GitHub Actions | |
| Estructura de pantallas por rol | |

## Stack

| Capa | Tecnología |
| --- | --- |
| App | Next.js (App Router), React, TypeScript estricto sin `any` |
| Interfaz | Tailwind CSS + shadcn/ui, mobile-first, PWA |
| Datos y login | Supabase: PostgreSQL, Auth y Row Level Security |
| Validación | Zod en toda entrada del servidor |
| Pruebas | Vitest (unitarias e integración contra Supabase) |
| CI | GitHub Actions |

```mermaid
flowchart LR
    R["Recepción<br/>(celular, PWA)"] --> A["Next.js<br/>App Router"]
    D["Dueño"] --> A
    A -->|"sesión del usuario<br/>(clave anon + RLS)"| S[("Supabase<br/>Postgres + Auth")]
    A -->|"solo servidor de sistema<br/>(service role)"| S
```

## Puesta en marcha

Requisitos: **Node 24** (ver `.nvmrc`) y npm.

```bash
npm ci
cp .env.example .env.local   # completar con las claves del proyecto de Supabase
npm run dev                  # http://localhost:3000
```

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Levanta el servidor de desarrollo. |
| `npm run build` | Compila para producción. |
| `npm run start` | Sirve la compilación de producción. |
| `npm run typecheck` | Verifica tipos con `tsc --noEmit`. |
| `npm run lint` | Corre ESLint. |
| `npm run test` | Pruebas unitarias con Vitest (no necesitan `.env.local`). |
| `npm run test:integration` | Pruebas de aislamiento entre gimnasios contra Supabase (necesitan `.env.local`). |
| `npm run db:types` | Regenera `src/lib/supabase/database.types.ts` desde la base. |

## Variables de entorno

Van en `.env.local`, que git ignora. **Nunca** en archivos versionados. `.env.example` lista los nombres sin valores.

| Variable | Dónde se usa |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Navegador y servidor. Debe ser `https`. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Navegador y servidor. Respeta RLS. |
| `SUPABASE_SERVICE_ROLE_KEY` | **Solo servidor de sistema** (cron, webhooks, scripts de admin). Salta RLS: jamás con prefijo `NEXT_PUBLIC_`. |
| `SUPABASE_DB_URL` | Solo local: migraciones y generación de tipos. |

Las variables se validan con Zod al usarse, no al importar, así que `build` y `test` funcionan sin `.env.local`. Una prueba vigila que ningún componente de cliente importe el cliente admin.

## Base de datos y seguridad

Las migraciones viven en `supabase/migrations/` y se aplican siempre con la CLI, nunca a mano desde el panel.

```bash
npx supabase db push --db-url "$SUPABASE_DB_URL"   # aplicar migraciones
npm run db:types                                    # regenerar tipos
npm run test:integration                            # probar el aislamiento
```

- **Toda tabla de negocio lleva `tenant_id` y RLS activo.** Sin política explícita, el acceso queda denegado.
- **Pertenencia y rol** se resuelven con funciones del esquema `private`, que no expone la API.
- **Usuarios autenticados:** solo lectura, más modificar `nombre` y `telefono_contacto` de su gimnasio si son dueños. Sin `TRUNCATE`, `TRIGGER` ni `REFERENCES`, tampoco en tablas futuras.
- **Alta de gimnasios y usuarios:** por ahora solo con la service role, desde scripts de admin.
- **Pruebas de integración** (aislamiento, revisión adversaria, login y alta) intentan cruzar datos entre gimnasios y confirman con el cliente admin que nada cambió.

## Administración

`npm run admin:alta -- --nombre "Gimnasio X" --telefono +59170000000 --dueno dueno@correo.com [--recepcion r1@correo.com ...]` crea el gimnasio y sus cuentas.
`npm run admin:demo` crea las cuentas de demostración; `npm run admin:demo -- --reset` las recrea.
Las contraseñas temporales aparecen una sola vez al finalizar el alta: guardalas en ese momento.

## Fechas y zona horaria

Se guarda en UTC (`timestamptz`). Las vigencias son `date` y se calculan en **America/La_Paz**: un pago a las 22:00 en Bolivia cuenta para ese día, aunque en UTC ya sea el siguiente. La lógica vive en `src/lib/vigencia/` y sus pruebas pasan en cualquier zona horaria.

## PWA

La app se instala en el celular (manifest, iconos y service worker). El service worker se registra solo en producción y **no guarda nada en caché**: la recepción puede compartir el dispositivo entre turnos y no debe quedar ningún dato del gimnasio guardado.

## Integración continua

GitHub Actions corre `typecheck`, `lint`, `test` y `build` en cada push y en cada pull request contra `main`. El workflow está en `.github/workflows/ci.yml` y no usa secretos. Las pruebas de integración no corren en CI porque necesitan la base.

## Estructura

```text
src/
  app/                 rutas, layout y manifest de la PWA
  components/          componentes (shadcn/ui en components/ui)
  lib/
    env*.ts            validación de variables de entorno
    supabase/          clientes de navegador, servidor y admin, y tipos generados
    vigencia/          fechas en La Paz y regla de vencimientos
supabase/migrations/   migraciones SQL versionadas
tests/integration/     pruebas contra Supabase
scripts/               utilidades de desarrollo
public/                service worker e iconos
```

## Cómo se trabaja

Las reglas para personas y agentes están en [`AGENTS.md`](AGENTS.md). En resumen:

- Una tarea, una rama `tarea/NN-nombre`. Nada entra a `main` sin revisión.
- Antes de entregar pasan `typecheck`, `lint` y `test`.
- Zona crítica (migraciones, RLS, login, vencimientos, cron, webhooks): pruebas obligatorias.
- Commits chicos, en español e imperativo.
