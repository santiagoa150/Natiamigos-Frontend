# Arquitectura — Natiamigos-Frontend

> Este archivo solo puede modificarse bajo solicitud explícita del usuario.

## Visión general

SPA Angular 22 (standalone, signals, zoneless) que consume la API de `Natiamigos-Backend`. Se organiza por contexto de negocio, espejo de los contextos del backend, más una carpeta `shared` para lo transversal. Solo el login se prerenderiza en el servidor (SSR); las páginas con sesión se renderizan en el navegador, porque la sesión vive allí.

## Estructura

- `app.config.ts` / `app.config.server.ts`: proveedores (router, hidratación, `provideHttpClient(withFetch())` con `authInterceptor`, `ErrorHandler` y el enlace de cada puerto con su adaptador).
- `app.routes.ts`: rutas con `loadComponent` y sus guards; `app.routes.server.ts`: qué se prerenderiza.
- `server.ts` / `main.server.ts`: servidor Express para SSR (`yarn serve:ssr` tras el build).
- Cada contexto: `domain/` (modelos, funciones puras y puertos como clases abstractas), `app/` (stores con signals), `infra/adapter/<tecnología>/` (http, router, excel, print…) y `ui/` (`page/`, `organism/`, `pipe/`).

## Contextos actuales

### `auth`

- `/login` (`LoginPage`, solo para invitados con `guestGuard`).
- `AuthStore`: el access token vive solo en memoria; al recargar, la sesión se recupera con la cookie httpOnly del refresh token. `authInterceptor` añade el token y, ante un 401, renueva una sola vez y reintenta; si no puede, vuelve al login con `reason=expired`.
- `authGuard` protege el shell; el login explica un usuario desactivado (403).

### `system-module`

- `SystemModuleStore` carga `GET /modules` y arma la navegación con `MODULE_CATALOG` (ruta y etiqueta de cada módulo).
- `moduleEnabledGuard` exige uno de los módulos de `data.module` (texto o lista); `defaultModuleGuard` lleva a `/` al módulo por defecto del usuario.

### `shell`

- Layout con la barra lateral (plegable en escritorio) y `/no-modules` para usuarios sin módulos.

### `natillera`

- `/natillera` (condiciones y clientes de la natillera elegida) y `/natillera/nueva` (`noActiveNatilleraGuard`).
- `NatilleraStore`: natilleras y la seleccionada, compartida por las demás páginas.

### `client`

- `/clientes` (lista paginada con búsqueda, filtro por natillera, alta, edición, exportar a Excel e imprimir) y `/clientes/:clientId` (detalle con sus aportes).
- `ClientDirectory` (todos los clientes de una natillera), `ClientListExporter` (Excel) y `ClientListPrinter` (impresión desde un iframe).

### `contribution`

- `/consolidado`: hoja de abonos editable por mes, con descarga a Excel (`ConsolidatedExporter`).
- `/mis-aportes` (módulo `SAVINGS`): aportes del cliente vinculado al usuario en la natillera activa, con mensajes para cada caso en que no hay nada que mostrar.
- `ContributionSheet` (estado y guardado de la hoja) y `client-statement` (resumen y tabla mes a mes, también usada en el detalle del cliente).

## `shared`

- `domain/error`: `AppError`, `APP_ERROR_MESSAGES` y `ErrorReporter`, el único lugar al que se reportan errores (hoy `ConsoleErrorReporter`; `ReportingErrorHandler` le envía los errores no controlados).
- `infra/adapter/http/http-client.adapter.ts`: envoltorio de `HttpClient` con `baseUrl = environment.API_URL`, timeout por petición (30 s por defecto, `timeoutMs`) y traducción de errores HTTP/timeout a `AppError` (incluido el `code` del backend).
- `infra/adapter/excel`: estilos y diseño de hoja comunes (`excel-style.ts`) y `downloadWorkbook`, que carga exceljs solo al exportar.
- `infra/adapter/file`: descarga de archivos. `infra/adapter/i18n/messages.es.json`: traducciones (locale `es`).
- `ui/atom` (`icon`, `number-input`, `password-input`), `ui/pipe` (`copCurrency`), `ui/signal` (`debounced`, `resourceAppError`) y `ui/theme` (`THEME_COLORS`, los colores del tema para Excel e impresión).

## Configuración

- `src/environments/environment.ts` (local, API en `http://localhost:4000/api`) y `environment.prod.ts` (`API_URL` vacío: la API se sirve en el mismo origen), con el tipo en `environment.type.ts`.
- Tailwind 4 vía `@tailwindcss/postcss` (`.postcssrc.json`); tema en `src/styles.css`.

## Cómo añadir una pantalla

1. Crear `context/<contexto>/ui/page/<pagina>/<pagina>.page.{ts,html}`.
2. Registrar la ruta con `loadComponent` en `app.routes.ts` y, si pertenece a un módulo, `data.module` con `moduleEnabledGuard` (y su entrada en `MODULE_CATALOG` si es un módulo nuevo).
3. Marcar los textos con `i18n="@@..."` y regenerar `messages.es.json` (`ng extract-i18n`).
4. Llamar al backend solo a través de un repositorio del contexto que use `HttpClientAdapter`, y reportar los errores con `ErrorReporter`.
