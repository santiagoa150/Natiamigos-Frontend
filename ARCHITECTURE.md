# Arquitectura — Natiamigos-Frontend

> Este archivo solo puede modificarse bajo solicitud explícita del usuario.

## Visión general

SPA Angular con renderizado en servidor (SSR) y componentes standalone. Se organiza por contexto de negocio, espejo de los contextos del backend, más una carpeta `shared` para lo transversal.

## Estructura

- `app.config.ts` / `app.config.server.ts`: proveedores (router, hidratación, `provideHttpClient(withFetch())`).
- `app.routes.ts`: rutas con `loadComponent`; `app.routes.server.ts`: configuración de renderizado en servidor.
- `server.ts` / `main.server.ts`: servidor Express para SSR (`yarn serve:ssr:Angular-Frontend-Template` tras el build).

## Contextos actuales

### `home`

- `ui/page/home/home.page.{ts,html}`: pantalla de login (correo + contraseña) con formulario reactivo y validaciones.
- Pendiente: conectar el botón "Ingresar" con `POST /auth/login` del backend y gestionar los tokens.

## `shared`

- `domain/error`: `AppError` y `APP_ERROR_MESSAGES`.
- `infra/adapter/http/http-client.adapter.ts`: envoltorio de `HttpClient` con `baseUrl = environment.API_URL`, métodos `get/post/put/patch/delete` y traducción de errores HTTP/timeout a `AppError`.
- `infra/adapter/i18n/messages.es.json`: traducciones al español (locale `es`).
- `ui/atom/password-input`: campo de contraseña como `ControlValueAccessor` con botón mostrar/ocultar.

## Configuración

- `src/environments/environment.ts` (local) y `environment.prod.ts`, con el tipo en `environment.type.ts`.
- Tailwind 4 vía `@tailwindcss/postcss` (`.postcssrc.json`); tema en `src/styles.css`.

## Cómo añadir una pantalla

1. Crear `context/<contexto>/ui/page/<pagina>/<pagina>.page.{ts,html}`.
2. Registrar la ruta con `loadComponent` en `app.routes.ts`.
3. Marcar los textos con `i18n="@@..."` y regenerar/actualizar `messages.es.json`.
4. Llamar al backend solo a través de `HttpClientAdapter`.
