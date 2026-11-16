# Minerva

SaaS multi-tenant para gimnasios en Bolivia.

## Instalación

```bash
npm install
```

## Desarrollo

```bash
npm run dev
```

## Scripts

| Script              | Qué hace                              |
| ------------------- | ------------------------------------- |
| `npm run dev`       | Levanta el servidor de desarrollo.    |
| `npm run build`     | Compila para producción.              |
| `npm run typecheck` | Verifica tipos con `tsc --noEmit`.    |
| `npm run lint`      | Corre ESLint.                         |
| `npm run test`      | Corre los tests con Vitest.           |

## PWA

La app está configurada como PWA instalable (manifest, iconos y service worker mínimo) para uso mobile-first en recepción y administración.
El componente `SwRegister` registra `/sw.js` únicamente en producción (`NODE_ENV === "production"`).
Por seguridad en dispositivos compartidos y aislamiento multi-tenant, el service worker no almacena caché ni intercepta respuestas de red.

## Variables de entorno

Van en `.env.local` (ignorado por git), nunca en archivos versionados:
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y
`SUPABASE_SERVICE_ROLE_KEY` (esta última es solo de servidor, jamás con
prefijo `NEXT_PUBLIC_`). `SUPABASE_DB_URL` es la cadena de conexión para
migraciones, solo local. `.env.example` lista los nombres sin valores.

## Base de datos

Aplicar migraciones: `npx supabase db push --db-url "$SUPABASE_DB_URL"`.
Regenerar tipos: `npm run db:types`.
Ejecutar pruebas de integración: `npm run test:integration`.
Definir en `.env.local`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` y `SUPABASE_DB_URL`.
