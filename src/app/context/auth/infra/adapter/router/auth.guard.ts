import { isPlatformServer } from '@angular/common';
import { PLATFORM_ID, inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from '../../../app/auth.store';
import { DEFAULT_AUTHENTICATED_URL } from '../../../domain/return-url';

/**
 * authGuard lets through only authenticated users, restoring the session from the refresh token cookie
 * when possible. Otherwise it redirects to the login page, remembering where the user wanted to go.
 */
export const authGuard: CanActivateFn = async (_route, state) => {
  const store = inject(AuthStore);
  const router = inject(Router);
  if (isPlatformServer(inject(PLATFORM_ID))) {
    return true;
  }
  if (await store.restoreSession()) {
    return true;
  }
  return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/**
 * guestGuard keeps authenticated users out of the login page.
 */
export const guestGuard: CanActivateFn = async () => {
  const store = inject(AuthStore);
  const router = inject(Router);
  if (isPlatformServer(inject(PLATFORM_ID))) {
    return true;
  }
  return (await store.restoreSession()) ? router.parseUrl(DEFAULT_AUTHENTICATED_URL) : true;
};
