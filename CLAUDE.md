# CLAUDE.md — Natiamigos-Frontend

> **Regla de edición:** este archivo y `ARCHITECTURE.md` solo pueden modificarse bajo solicitud explícita del usuario. No los edites por iniciativa propia, ni siquiera para "mantenerlos al día".

## Propósito

Cliente web de **Natiamigos**, una aplicación para gestionar _natilleras_ (grupos de ahorro colectivo). Hoy tiene la pantalla de login (sin conectar aún al backend). Consume la API de `Natiamigos-Backend` (repositorio independiente) por HTTP.

## Stack

Angular 22 (standalone, signals, SSR con `@angular/ssr`) · TypeScript · Tailwind CSS 4 · i18n nativo de Angular (`@angular/localize`, español) · Vitest · ESLint + Prettier · Yarn 1.

## Comandos

- `yarn install` · `yarn start` (http://localhost:4200) · `yarn build` · `yarn lint` · `yarn test`
- La URL de la API está en `src/environments/environment*.ts` (`API_URL`, en local `http://localhost:4000/api`).

## Estructura

```
src/app/
  app.ts, app.config.ts, app.routes.ts (+ variantes .server)
  context/<contexto>/ui/page/<pagina>/<pagina>.page.{ts,html}
  shared/
    domain/error/        # AppError y constantes de error
    infra/adapter/
      http/              # HttpClientAdapter
      i18n/              # messages.es.json
    ui/atom/<nombre>/    # componentes reutilizables (*.atom.ts)
src/environments/
public/                  # logos y favicon
```

Detalle en [ARCHITECTURE.md](ARCHITECTURE.md).

## Guidelines

- **Organización por contexto** (`context/<nombre>`), igual que el backend; lo reutilizable va en `shared`.
- **Componentes standalone** con `@Component`, carga perezosa de páginas en `app.routes.ts` (`loadComponent`). Preferir `signal`/`inject()` sobre decoradores y constructores cuando sea posible.
- **Convención de nombres:** `*.page.ts` para páginas, `*.atom.ts` para componentes base; archivos `.html` separados.
- **HTTP:** todas las llamadas pasan por `HttpClientAdapter` (no usar `HttpClient` directo en componentes). Los errores se normalizan a `AppError`.
- **i18n:** todo texto visible lleva `i18n="@@<contexto>.<seccion>.<clave>"` (y `i18n-placeholder` donde aplique). Las traducciones viven en `shared/infra/adapter/i18n/messages.es.json`; regenerar con `ng extract-i18n`.
- **Estilos:** Tailwind con la paleta `primary-*` / `secondary-*` del tema (`src/styles.css`); evitar CSS propio salvo necesidad.
- **Formularios:** reactivos (`FormGroup`), con mensaje de error por campo.
- **SSR:** no usar `window`/`document` sin proteger; el código debe poder ejecutarse en servidor.
- **Estilo:** Prettier (2 espacios, comillas simples, 100 columnas) y ESLint con `angular-eslint`.

## Git

- Commits en **Conventional Commits** (`feat`, `fix`, `chore`, `refactor`, `docs`, `test`, `build`, `ci`, `perf`, `style`, `revert`), validados por commitlint en el hook `commit-msg`. Ejemplo: `feat(home): connect login form to API`.
- El hook `pre-commit` ejecuta lint-staged (eslint + prettier). No saltarse los hooks.
