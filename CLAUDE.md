# CLAUDE.md — Natiamigos-Frontend

> **Regla de edición:** este archivo y `ARCHITECTURE.md` solo pueden modificarse bajo solicitud explícita del usuario. No los edites por iniciativa propia, ni siquiera para "mantenerlos al día".

## Propósito

Cliente web de **Natiamigos**, una aplicación para gestionar _natilleras_ (grupos de ahorro colectivo). Tiene el login, la natillera de cada año (condiciones, creación desde cero o copiando una finalizada), los clientes (alta, edición, membresía, Excel e impresión), el consolidado de abonos editable como hoja de cálculo y "Mis aportes" para el cliente vinculado al usuario. Consume la API de `Natiamigos-Backend` (repositorio independiente) por HTTP.

## Stack

Angular 22 (SPA: standalone, signals, zoneless; sin SSR) · TypeScript · Tailwind CSS 4 · i18n nativo de Angular (`@angular/localize`, español) · exceljs · Vitest · ESLint + Prettier · Yarn 1 · nginx en producción.

## Comandos

- `yarn install` · `yarn start` (http://localhost:4200) · `yarn build` · `yarn lint` · `yarn test` (Vitest; `yarn test --include <glob>` filtra) · `yarn test:cov` (con cobertura; falla por debajo del 90%) · `yarn test:nginx` (pruebas del generador de la CSP).
- `npx ng extract-i18n` regenera `messages.es.json`; el archivo debe conservar `"locale": "es"` y las traducciones existentes no deben cambiar.
- La URL de la API está en `src/environments/environment*.ts` (`API_URL`: en local `http://localhost:4000/api`; en producción `/api`, en el mismo origen).
- `docker build -t natiamigos-frontend .` construye la imagen de producción: nginx sirve la SPA en el puerto 8080 y reenvía `/api/` al backend de `API_UPSTREAM` (por defecto `http://backend:4000`). Ver [Dockerfile](Dockerfile) y [nginx/](nginx).

## Estructura

```
src/
  main.ts, styles.css, test-setup.ts
  app/
    app.ts, app.config.ts, app.routes.ts
    context/<contexto>/              # auth, system-module, shell, natillera, client, contribution
      domain/                        # modelos, funciones puras, puertos (clases abstractas)
      app/                           # stores y servicios con signals
      infra/adapter/<tecnologia>/    # http, router, excel, print, ...
      ui/
        page/<pagina>/<pagina>.page.{ts,html}
        organism/<nombre>/<nombre>.organism.{ts,html}
        pipe/
    shared/
      domain/error/                  # AppError, mensajes y ErrorReporter
      infra/adapter/                 # http (HttpClientAdapter), console, excel, file, i18n (messages.es.json)
      ui/                            # atom/, pipe/, signal/, theme/
  environments/
  testing/                           # fakes, builders y repositorios en memoria de las pruebas
nginx/                               # plantilla de nginx, cabeceras de seguridad y generador de la CSP
public/                              # logos y favicon
```

Detalle en [ARCHITECTURE.md](ARCHITECTURE.md).

## Guidelines

- **Organización por contexto** (`context/<nombre>`), igual que el backend; lo reutilizable va en `shared`.
- **Componentes standalone** con `@Component`, carga perezosa de páginas en `app.routes.ts` (`loadComponent`). Preferir `signal`/`computed`/`input()`/`output()`/`model()` e `inject()` sobre decoradores y constructores.
- **Páginas delgadas:** una página orquesta (stores, navegación, estado compartido) y delega las secciones con lógica o marcado propio en organismos (`ui/organism/`), que reciben datos por `input()` y avisan por `output()`. Si una página o un organismo crece demasiado, se divide.
- **Convención de nombres:** `*.page.ts` para páginas, `*.organism.ts` para secciones de una página, `*.atom.ts` para componentes base; archivos `.html` separados.
- **HTTP:** todas las llamadas pasan por `HttpClientAdapter` desde un repositorio del contexto (no usar `HttpClient` directo en componentes). Los errores se normalizan a `AppError`; una petición lenta puede ampliar su tiempo con `timeoutMs`.
- **Errores:** se reportan con `ErrorReporter` (`shared/domain/error`); no usar `console.*` directamente.
- **i18n:** todo texto visible lleva `i18n="@@<contexto>.<seccion>.<clave>"` (y `i18n-placeholder`/`i18n-aria-label` donde aplique); en TypeScript, `$localize` con su id. Al mover un texto de componente se conserva su id.
- **Estilos:** Tailwind con la paleta del tema (`src/styles.css`, `shared/ui/theme`); evitar CSS propio salvo necesidad.
- **Formularios:** reactivos (`FormGroup`), con mensaje de error por campo.
- **Navegador:** la app es una SPA sin SSR; se puede usar `window`, `document` y `localStorage`.
- **Pruebas unitarias obligatorias:** todo lo que se desarrolle o cambie lleva sus pruebas en el mismo cambio, en un `*.spec.ts` junto al archivo: funciones de dominio, stores, adaptadores, pipes, organismos y páginas (con `TestBed` y las dependencias simuladas con los fakes de `src/testing`; sin red). Se prueba lo que ve y hace el usuario (texto, estados, eventos emitidos), no detalles internos. La cobertura no baja del 90% (`yarn test:cov` falla si baja). No se commitea con pruebas en rojo.
- **CSP:** no se agregan scripts en línea ni manejadores `on*` en el HTML; una fuente externa nueva (fuentes, imágenes, otra API) se declara en `nginx/csp-header.mjs`.
- **Estilo:** Prettier (2 espacios, comillas simples, 100 columnas) y ESLint con `angular-eslint`.

## Git

- Commits en **Conventional Commits** (`feat`, `fix`, `chore`, `refactor`, `docs`, `test`, `build`, `ci`, `perf`, `style`, `revert`), validados por commitlint en el hook `commit-msg`. Ejemplo: `feat(auth): restore the session on reload`.
- El hook `pre-commit` ejecuta lint-staged (eslint + prettier). No saltarse los hooks.
- No commitear secretos ni `.env`.
