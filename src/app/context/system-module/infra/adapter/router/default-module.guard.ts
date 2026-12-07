import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SystemModuleStore } from '../../../app/system-module.store';
import { NO_MODULES_URL } from './module-enabled.guard';

/**
 * Where to go when the modules cannot be loaded: a page the navigation can show the error from. Every
 * role has the savings module.
 */
const FALLBACK_URL = '/mis-aportes';

/**
 * defaultModuleGuard sends the user to the module its role lands on (e.g. SAVINGS for a client,
 * NATILLERA for an owner). It never activates its own route.
 */
export const defaultModuleGuard: CanActivateFn = async () => {
  const store = inject(SystemModuleStore);
  const router = inject(Router);

  await store.load();
  if (store.status() === 'error') {
    return router.parseUrl(FALLBACK_URL);
  }
  return router.parseUrl(store.defaultRoute() ?? NO_MODULES_URL);
};
