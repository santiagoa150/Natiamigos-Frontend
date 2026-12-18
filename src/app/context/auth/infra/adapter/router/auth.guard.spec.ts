import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthStore } from '../../../app/auth.store';
import { authGuard, guestGuard } from './auth.guard';

describe('auth guards', () => {
  const store = { restoreSession: vi.fn<() => Promise<boolean>>() };
  const route = {} as ActivatedRouteSnapshot;
  const state = { url: '/clientes?x=1' } as RouterStateSnapshot;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthStore, useValue: store }],
    });
  });

  const run = (guard: typeof authGuard) =>
    TestBed.runInInjectionContext(() => guard(route, state)) as Promise<boolean | UrlTree>;
  const url = (result: boolean | UrlTree) => TestBed.inject(Router).serializeUrl(result as UrlTree);

  describe('authGuard', () => {
    it('lets a user with a session in', async () => {
      store.restoreSession.mockResolvedValue(true);

      expect(await run(authGuard)).toBe(true);
    });

    it('sends a guest to the login, to come back afterwards', async () => {
      store.restoreSession.mockResolvedValue(false);

      expect(url(await run(authGuard))).toBe('/login?returnUrl=%2Fclientes%3Fx%3D1');
    });
  });

  describe('guestGuard', () => {
    it('lets a guest see the login', async () => {
      store.restoreSession.mockResolvedValue(false);

      expect(await run(guestGuard)).toBe(true);
    });

    it('sends a user with a session home', async () => {
      store.restoreSession.mockResolvedValue(true);

      expect(url(await run(guestGuard))).toBe('/');
    });
  });
});
