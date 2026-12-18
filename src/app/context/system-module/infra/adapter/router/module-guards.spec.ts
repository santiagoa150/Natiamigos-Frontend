import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SystemModuleStatus, SystemModuleStore } from '../../../app/system-module.store';
import { defaultModuleGuard } from './default-module.guard';
import { moduleEnabledGuard } from './module-enabled.guard';

describe('module guards', () => {
  const store = {
    load: vi.fn(() => Promise.resolve()),
    status: vi.fn<() => SystemModuleStatus>(() => 'ready'),
    isEnabled: vi.fn((name: string) => name === 'CLIENTS'),
    defaultRoute: vi.fn<() => string | null>(() => '/natillera'),
  };
  const state = {} as RouterStateSnapshot;

  beforeEach(() => {
    vi.clearAllMocks();
    store.status.mockReturnValue('ready');
    store.defaultRoute.mockReturnValue('/natillera');
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: SystemModuleStore, useValue: store }],
    });
  });

  const run = (guard: typeof moduleEnabledGuard, module?: string | string[]) =>
    TestBed.runInInjectionContext(() =>
      guard({ data: { module } } as unknown as ActivatedRouteSnapshot, state),
    ) as Promise<boolean | UrlTree>;
  const url = (result: boolean | UrlTree) => TestBed.inject(Router).serializeUrl(result as UrlTree);

  describe('moduleEnabledGuard', () => {
    it('opens the page of an enabled module', async () => {
      expect(await run(moduleEnabledGuard, 'CLIENTS')).toBe(true);
      expect(store.load).toHaveBeenCalled();
    });

    it('opens a page reached from several modules when any of them is enabled', async () => {
      expect(await run(moduleEnabledGuard, ['SAVINGS', 'CLIENTS'])).toBe(true);
    });

    it('sends the user to its default module when the module is off', async () => {
      expect(url(await run(moduleEnabledGuard, 'SAVINGS'))).toBe('/natillera');
    });

    it('sends the user to the page without modules when it has none', async () => {
      store.defaultRoute.mockReturnValue(null);

      expect(url(await run(moduleEnabledGuard, 'SAVINGS'))).toBe('/no-modules');
    });

    it('opens the page when the modules cannot be loaded, so the navigation shows the error', async () => {
      store.status.mockReturnValue('error');

      expect(await run(moduleEnabledGuard, 'SAVINGS')).toBe(true);
    });
  });

  describe('defaultModuleGuard', () => {
    it('sends the user to its default module', async () => {
      expect(url(await run(defaultModuleGuard))).toBe('/natillera');
    });

    it('sends the user to the page without modules when it has none', async () => {
      store.defaultRoute.mockReturnValue(null);

      expect(url(await run(defaultModuleGuard))).toBe('/no-modules');
    });

    it('sends the user to its savings when the modules cannot be loaded', async () => {
      store.status.mockReturnValue('error');

      expect(url(await run(defaultModuleGuard))).toBe('/mis-aportes');
    });
  });
});
