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

## Integración continua

GitHub Actions corre `npm ci`, `npm run typecheck`, `npm run lint`, `npm run test` y `npm run build` en cada push a cualquier rama y en cada pull request contra `main`.
El workflow está en `.github/workflows/ci.yml` y no usa secretos ni variables de entorno.
