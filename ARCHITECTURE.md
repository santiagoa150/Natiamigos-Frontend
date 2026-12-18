# Arquitectura — Natiamigos-Frontend

> Este archivo solo puede modificarse bajo solicitud explícita del usuario.

## Visión general

SPA Angular 22 (standalone, signals, zoneless) que consume la API de `Natiamigos-Backend`. Se organiza por contexto de negocio, espejo de los contextos del backend, más una carpeta `shared` para lo transversal. Todo se renderiza en el navegador (no hay SSR): en producción nginx sirve los archivos estáticos y reenvía `/api/` al backend, así que la app y la API comparten origen.

## Estructura

- `app.config.ts`: proveedores (router, `provideHttpClient(withFetch())` con `authInterceptor`, `ErrorHandler` y el enlace de cada puerto con su adaptador).
- `app.routes.ts`: rutas con `loadComponent` y sus guards.
- Cada contexto: `domain/` (modelos, funciones puras y puertos como clases abstractas), `app/` (stores con signals), `infra/adapter/<tecnología>/` (http, router, excel, print…) y `ui/` (`page/`, `organism/`, `pipe/`).
- Una página orquesta: lee los stores, guarda el estado que comparten sus secciones y navega. Las secciones con lógica o marcado propio son organismos (`ui/organism/`), con `input()`/`model()` para los datos y `output()` para los eventos; los que solo ordenan su contenido dentro de la página usan `host: { class: 'contents' }`.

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
- `/natillera/nueva` define sus condiciones en `new-natillera.terms.ts` (grupos, validadores y mensajes) y las muestra con los organismos `natillera-term-field` (una condición, con lo que valía en la natillera copiada) y `natillera-clients-chooser` (los clientes, con `client-picker`).

### `client`

- `/clientes` (lista paginada con búsqueda, filtro por natillera, alta, edición, exportar a Excel e imprimir) y `/clientes/:clientId` (detalle con sus aportes).
- `ClientDirectory` (todos los clientes de una natillera), `ClientListExporter` (Excel) y `ClientListPrinter` (impresión desde un iframe).
- `/clientes` se arma con `client-filters` (natillera o todos, y búsqueda), `client-list-actions` (elegir, imprimir y descargar), `client-membership-panel` (mientras se eligen los clientes de la natillera activa), `client-row` / `client-member-row` (cada cliente) y `client-pager`.

### `contribution`

- `/consolidado`: hoja de abonos editable por mes, con descarga a Excel (`ConsolidatedExporter`).
- `/mis-aportes` (módulo `SAVINGS`): aportes del cliente vinculado al usuario en la natillera activa, con mensajes para cada caso en que no hay nada que mostrar.
- `ContributionSheet` (estado y guardado de la hoja, provisto por la página) y `client-statement` (resumen y tabla mes a mes, también usada en el detalle del cliente).
- `/consolidado` se arma con `consolidated-summary` (totales), `consolidated-toolbar` (búsqueda y estado del guardado) y `consolidated-grid` (la hoja: selección, edición, teclado y portapapeles).

## `shared`

- `domain/error`: `AppError`, `APP_ERROR_MESSAGES` y `ErrorReporter`, el único lugar al que se reportan errores (hoy `ConsoleErrorReporter`; `ReportingErrorHandler` le envía los errores no controlados).
- `infra/adapter/http/http-client.adapter.ts`: envoltorio de `HttpClient` con `baseUrl = environment.API_URL`, timeout por petición (30 s por defecto, `timeoutMs`) y traducción de errores HTTP/timeout a `AppError` (incluido el `code` del backend).
- `infra/adapter/excel`: estilos y diseño de hoja comunes (`excel-style.ts`) y `downloadWorkbook`, que carga exceljs solo al exportar.
- `infra/adapter/file`: descarga de archivos. `infra/adapter/i18n/messages.es.json`: traducciones (locale `es`).
- `ui/atom` (`icon`, `number-input`, `password-input`), `ui/pipe` (`copCurrency`), `ui/signal` (`debounced`, `resourceAppError`) y `ui/theme` (`THEME_COLORS`, los colores del tema para Excel e impresión).

## Configuración

- `src/environments/environment.ts` (local, API en `http://localhost:4000/api`) y `environment.prod.ts` (`API_URL = '/api'`: la API se sirve en el mismo origen), con el tipo en `environment.type.ts`.
- Tailwind 4 vía `@tailwindcss/postcss` (`.postcssrc.json`); tema en `src/styles.css`.
- El build solo genera el locale `es` (`dist/natiamigos-frontend/browser/es`, con `baseHref` `/`).

## Despliegue

- `Dockerfile` en dos etapas: compila con Node y sirve con `nginx-unprivileged` (puerto 8080, sin root).
- `nginx/default.conf.template`: `/api/` se reenvía a `${API_UPSTREAM}` (variable de entorno del contenedor, por defecto `http://backend:4000`); los archivos con hash se cachean un año; cualquier otra ruta devuelve `index.html` sin caché, para que las rutas de Angular funcionen al recargar.
- `nginx/security-headers.conf`: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` y `Content-Security-Policy` en todas las respuestas.
- **CSP:** el build de producción usa `security.autoCsp` (`angular.json`): Angular calcula el hash de sus scripts en línea y escribe un `<meta>` con un `script-src` estricto (`'strict-dynamic'` + hashes). Al construir la imagen, `nginx/csp-header.mjs` lee ese `script-src` del `index.html`, le suma el resto de directivas (`default-src 'self'`, fuentes y estilos de Google Fonts, `connect-src 'self'`, `frame-ancestors 'none'`, ...) y genera `/etc/nginx/snippets/csp.conf`, incluido por `security-headers.conf`. Si el `index.html` no trae el `<meta>` el build de la imagen falla. Una fuente externa nueva (estilos, imágenes, API) se agrega en `OTHER_DIRECTIVES` de ese script; sus pruebas corren con `yarn test:nginx` y al construir la imagen.

## Pruebas

- Vitest con el builder `@angular/build:unit-test` (jsdom). `src/test-setup.ts` registra los datos del locale español como `source`, el locale en que están escritos los textos.
- Cada archivo con lógica tiene su `*.spec.ts` al lado. Los componentes se prueban con `TestBed`, fijando sus entradas con `setInput` y simulando sus dependencias (repositorios, `ContributionSheet`) con fakes; se comprueba el texto, los estados y los eventos emitidos. Las páginas con ruta se abren con `RouterTestingHarness`.
- `src/testing/` tiene lo compartido por las pruebas: `fakes.ts` (`fakeHttp()` para probar repositorios HTTP, builders `aNatillera`, `aClient`, `aStatement`, `aJwt` y ayudas para leer el DOM: `textOf`, `query`, `button`) y `repositories.ts` (`InMemoryClientRepository` e `InMemoryNatilleraRepository`, que responden como la API, y `failWith(status)` para simular errores). Queda fuera del build, de la cobertura y de la imagen Docker.
- Cobertura con `@vitest/coverage-v8` (`yarn test:cov`): mide `src/app` sin los specs y falla por debajo del 90% en sentencias, ramas, funciones o líneas (`coverageThresholds` en `angular.json`). El informe HTML queda en `coverage/`.
- `vi.mock` no funciona con imports relativos en el builder de Angular: las dependencias se reemplazan con proveedores de `TestBed` o con `vi.spyOn`.

## Cómo añadir una pantalla

1. Crear `context/<contexto>/ui/page/<pagina>/<pagina>.page.{ts,html}`.
2. Registrar la ruta con `loadComponent` en `app.routes.ts` y, si pertenece a un módulo, `data.module` con `moduleEnabledGuard` (y su entrada en `MODULE_CATALOG` si es un módulo nuevo).
3. Marcar los textos con `i18n="@@..."` y regenerar `messages.es.json` (`ng extract-i18n`).
4. Llamar al backend solo a través de un repositorio del contexto que use `HttpClientAdapter`, y reportar los errores con `ErrorReporter`.
5. Separar en organismos las secciones con lógica propia y escribir las pruebas de lo nuevo (`*.spec.ts`).
