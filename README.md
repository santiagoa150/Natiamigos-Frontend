# Natiamigos — Frontend

Cliente web de **Natiamigos**, una aplicación para gestionar _natilleras_ (grupos de ahorro colectivo): la natillera de cada año, sus clientes, el consolidado de abonos y los aportes de cada cliente. Consume la API de [Natiamigos-Backend](../Natiamigos-Backend), un repositorio aparte.

Angular 22 (SPA standalone, signals, zoneless) · Tailwind CSS 4 · i18n nativo en español · Vitest · nginx en producción.

## Requisitos

- Node según [`.nvmrc`](.nvmrc) (24.x) y Yarn 1.
- El backend corriendo en `http://localhost:4000` (ver su README).

## Puesta en marcha

```bash
yarn install
yarn start        # http://localhost:4200
```

La URL de la API está en [`src/environments`](src/environments): en local `http://localhost:4000/api`; en producción `/api`, en el mismo origen que el frontend (nginx la reenvía al backend).

## Comandos

| Comando               | Qué hace                                           |
| --------------------- | -------------------------------------------------- |
| `yarn start`          | Servidor de desarrollo con recarga.                |
| `yarn build`          | Build de producción en `dist/natiamigos-frontend`. |
| `yarn test`           | Pruebas unitarias (Vitest).                        |
| `yarn test:cov`       | Pruebas con cobertura; falla por debajo del 90%.   |
| `yarn test:nginx`     | Pruebas del generador de la CSP de nginx.          |
| `yarn lint`           | ESLint (TypeScript y plantillas).                  |
| `npx ng extract-i18n` | Regenera `messages.es.json` tras cambiar textos.   |

## Docker

```bash
docker build -t natiamigos-frontend .
docker run -p 8080:8080 -e API_UPSTREAM=http://<backend>:4000 natiamigos-frontend
```

La imagen sirve la SPA con nginx en el puerto 8080 y reenvía `/api/` a `API_UPSTREAM` (por defecto `http://backend:4000`, el nombre del servicio del backend en la misma red). Sus respuestas llevan una `Content-Security-Policy` estricta generada al construirla (ver [ARCHITECTURE.md](ARCHITECTURE.md#despliegue)).

## Más información

- [ARCHITECTURE.md](ARCHITECTURE.md): contextos, rutas y piezas compartidas.
- [CLAUDE.md](CLAUDE.md): convenciones del repositorio.
