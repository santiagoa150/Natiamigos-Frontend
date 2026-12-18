import { TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorReporter } from '../../../shared/domain/error/error-reporter';
import { SystemModule } from '../domain/system-module';
import { SystemModuleRepository } from '../domain/system-module.repository';
import { SystemModuleStore } from './system-module.store';

const module = (name: string, changes: Partial<SystemModule> = {}): SystemModule => ({
  name,
  icon: name.toLowerCase(),
  enabled: true,
  isDefault: false,
  ...changes,
});

describe('SystemModuleStore', () => {
  const repository = { getEnabled: vi.fn<() => Observable<SystemModule[]>>() };
  const reporter = { error: vi.fn(), warn: vi.fn() };
  let store: SystemModuleStore;

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        { provide: SystemModuleRepository, useValue: repository },
        { provide: ErrorReporter, useValue: reporter },
      ],
    });
    store = TestBed.inject(SystemModuleStore);
  });

  it('builds the navigation of the enabled modules that have a page, in the order of the API', async () => {
    repository.getEnabled.mockReturnValue(
      of([
        module('CLIENTS'),
        module('LOANS'),
        module('NATILLERA', { isDefault: true }),
        module('SAVINGS', { enabled: false }),
      ]),
    );

    await store.load();

    expect(store.status()).toBe('ready');
    expect(store.navigation()).toEqual([
      { name: 'CLIENTS', icon: 'clients', label: 'Clientes', route: '/clientes', isDefault: false },
      {
        name: 'NATILLERA',
        icon: 'natillera',
        label: 'Natillera',
        route: '/natillera',
        isDefault: true,
      },
    ]);
    expect(reporter.warn).toHaveBeenCalledWith(
      'SystemModuleStore',
      'Module "LOANS" has no page yet; skipped.',
    );
    expect(store.isEnabled('CLIENTS')).toBe(true);
    expect(store.isEnabled('SAVINGS')).toBe(false);
    expect(store.defaultRoute()).toBe('/natillera');
  });

  it('lands on the first module when none of those with a page is the default', async () => {
    repository.getEnabled.mockReturnValue(of([module('SAVINGS'), module('CLIENTS')]));

    await store.load();

    expect(store.defaultRoute()).toBe('/mis-aportes');
  });

  it('has no route to land on without modules', async () => {
    repository.getEnabled.mockReturnValue(of([]));

    await store.load();

    expect(store.defaultRoute()).toBeNull();
  });

  it('loads once for callers waiting at the same time, and again only when forced', async () => {
    const answer = new Subject<SystemModule[]>();
    repository.getEnabled.mockReturnValue(answer);

    const first = store.load();
    const second = store.load();
    expect(store.status()).toBe('loading');
    answer.next([module('CLIENTS')]);
    answer.complete();
    await Promise.all([first, second]);
    await store.load();

    expect(repository.getEnabled).toHaveBeenCalledTimes(1);

    repository.getEnabled.mockReturnValue(of([module('SAVINGS')]));
    await store.load(true);

    expect(repository.getEnabled).toHaveBeenCalledTimes(2);
    expect(store.isEnabled('SAVINGS')).toBe(true);
  });

  it('tells when the modules cannot be loaded, and tries again on the next load', async () => {
    repository.getEnabled.mockReturnValue(throwError(() => new Error('offline')));

    await store.load();

    expect(store.status()).toBe('error');

    repository.getEnabled.mockReturnValue(of([module('CLIENTS')]));
    await store.load();

    expect(store.status()).toBe('ready');
  });

  it('forgets the modules on reset', async () => {
    repository.getEnabled.mockReturnValue(of([module('CLIENTS')]));
    await store.load();

    store.reset();

    expect(store.status()).toBe('idle');
    expect(store.navigation()).toEqual([]);
  });
});
