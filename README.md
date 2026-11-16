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
