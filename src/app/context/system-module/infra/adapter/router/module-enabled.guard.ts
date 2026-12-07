import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SystemModuleStore } from '../../../app/system-module.store';

export const NO_MODULES_URL = '/no-modules';

/**
 * moduleEnabledGuard blocks a page whose module (`data.module`) is turned off, redirecting to the
 * user's default module. A page reached from several modules lists them all; any of them is enough. If the modules cannot be loaded the page is allowed and the navigation shows the
 * error: the API still authorizes every data request, so this guard is about navigation, not security.
 */
export const moduleEnabledGuard: CanActivateFn = async (route) => {
  const store = inject(SystemModuleStore);
  const router = inject(Router);
  const module = route.data['module'] as string | readonly string[];
  const names = typeof module === 'string' ? [module] : module;

  await store.load();
  if (store.status() === 'error' || names.some((name) => store.isEnabled(name))) {
    return true;
  }
  return router.parseUrl(store.defaultRoute() ?? NO_MODULES_URL);
};
