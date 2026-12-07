import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * The login page is prerendered (public and the same for everyone). Authenticated pages render in
 * the browser: the session lives in the browser (in-memory token + httpOnly cookie for the API),
 * so the server cannot render them for a specific user.
 */
export const serverRoutes: ServerRoute[] = [
  { path: 'login', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Client },
];
