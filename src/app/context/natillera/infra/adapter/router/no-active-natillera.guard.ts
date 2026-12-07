import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { NatilleraStore } from '../../../app/natillera.store';

export const NATILLERA_URL = '/natillera';

/**
 * noActiveNatilleraGuard lets the user start a natillera only while none is active, sending them
 * to the active one otherwise. If the natilleras cannot be loaded the page is allowed: the API
 * still refuses a second active natillera.
 */
export const noActiveNatilleraGuard: CanActivateFn = async () => {
  const store = inject(NatilleraStore);
  const router = inject(Router);

  await store.load();
  return store.current() ? router.parseUrl(NATILLERA_URL) : true;
};
