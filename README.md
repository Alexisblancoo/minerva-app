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

## Variables de entorno

Van en `.env.local` (ignorado por git), nunca en archivos versionados:
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y
`SUPABASE_SERVICE_ROLE_KEY` (esta última es solo de servidor, jamás con
prefijo `NEXT_PUBLIC_`). `SUPABASE_DB_URL` es la cadena de conexión para
migraciones, solo local. `.env.example` lista los nombres sin valores.

