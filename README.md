# Natiamigos — Frontend

Cliente web de **Natiamigos**, una aplicación para gestionar _natilleras_ (grupos de ahorro colectivo): la natillera de cada año, sus clientes, el consolidado de abonos y los aportes de cada cliente. Consume la API de [Natiamigos-Backend](../Natiamigos-Backend), un repositorio aparte.

Angular 22 (standalone, signals, SSR solo para el login) · Tailwind CSS 4 · i18n nativo en español · Vitest.

## Requisitos

- Node según [`.nvmrc`](.nvmrc) (24.x) y Yarn 1.
- El backend corriendo en `http://localhost:4000` (ver su README).

## Puesta en marcha

```bash
yarn install
yarn start        # http://localhost:4200
```

La URL de la API está en [`src/environments`](src/environments): en local `http://localhost:4000/api`; en producción vacía, porque se espera la API en el mismo origen (detrás del mismo dominio que el frontend).

## Comandos

| Comando               | Qué hace                                           |
| --------------------- | -------------------------------------------------- |
| `yarn start`          | Servidor de desarrollo con recarga.                |
| `yarn build`          | Build de producción en `dist/natiamigos-frontend`. |
| `yarn serve:ssr`      | Sirve el build con el servidor Express de SSR.     |
| `yarn test`           | Pruebas unitarias (Vitest).                        |
| `yarn lint`           | ESLint (TypeScript y plantillas).                  |
| `npx ng extract-i18n` | Regenera `messages.es.json` tras cambiar textos.   |

## Más información

- [ARCHITECTURE.md](ARCHITECTURE.md): contextos, rutas y piezas compartidas.
- [CLAUDE.md](CLAUDE.md): convenciones del repositorio.
