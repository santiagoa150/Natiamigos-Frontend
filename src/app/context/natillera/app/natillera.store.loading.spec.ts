import { TestBed } from '@angular/core/testing';
import { Subject, firstValueFrom, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aNatillera } from '../../../../testing/fakes';
import { InMemoryNatilleraRepository } from '../../../../testing/repositories';
import { Natillera } from '../domain/natillera';
import { NatilleraRepository } from '../domain/natillera.repository';
import { NatilleraStore } from './natillera.store';

describe('NatilleraStore loading and choosing', () => {
  let repository: InMemoryNatilleraRepository;
  let store: NatilleraStore;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 5, 1));
    repository = new InMemoryNatilleraRepository([
      aNatillera({ id: 'n24', year: 2024, status: 'FINISHED' }),
      aNatillera({ id: 'n26', year: 2026 }),
      aNatillera({ id: 'n25', year: 2025, status: 'FINISHED' }),
    ]);
    TestBed.configureTestingModule({
      providers: [{ provide: NatilleraRepository, useValue: repository }],
    });
    store = TestBed.inject(NatilleraStore);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts on the active natillera, with every natillera from the most recent year', async () => {
    await store.load();

    expect(store.status()).toBe('ready');
    expect(store.all().map(({ year }) => year)).toEqual([2026, 2025, 2024]);
    expect(store.current()?.year).toBe(2026);
    expect(store.selected()?.year).toBe(2026);
    expect(store.latestFinished()?.year).toBe(2025);
    expect(store.isViewingOther()).toBe(false);
    expect(store.suggestedYear()).toBe(2027);
    expect(store.hasYear(2025)).toBe(true);
    expect(store.hasYear(2030)).toBe(false);
  });

  it('lets the user look at a finished natillera and go back to the current one', async () => {
    await store.load();

    store.select(2024);

    expect(store.selected()?.year).toBe(2024);
    expect(store.isViewingOther()).toBe(true);

    store.showCurrent();

    expect(store.selected()?.year).toBe(2026);
  });

  it('suggests this year when there is no natillera yet, and selects none', async () => {
    repository.natilleras = [];

    await store.load();

    expect(store.suggestedYear()).toBe(2026);
    expect(store.selected()).toBeNull();
    expect(store.isViewingOther()).toBe(false);
    expect(store.latestFinished()).toBeNull();
  });

  it('loads once for callers waiting at the same time, and again only when forced', async () => {
    const answer = new Subject<Natillera[]>();
    const getAll = vi.spyOn(repository, 'getAll').mockReturnValueOnce(answer);

    const first = store.load();
    const second = store.load();
    expect(store.status()).toBe('loading');
    answer.next([]);
    answer.complete();
    await Promise.all([first, second]);
    await store.load();

    expect(getAll).toHaveBeenCalledTimes(1);

    await store.load(true);

    expect(getAll).toHaveBeenCalledTimes(2);
    expect(store.all()).toHaveLength(3);
  });

  it('tells when the natilleras cannot be loaded', async () => {
    vi.spyOn(repository, 'getAll').mockReturnValueOnce(throwError(() => new Error('offline')));

    await store.load();

    expect(store.status()).toBe('error');
  });

  it('takes the user to a natillera once it is created', async () => {
    repository.natilleras = [aNatillera({ id: 'n25', year: 2025, status: 'FINISHED' })];
    await store.load();
    store.select(2025);

    const created = await firstValueFrom(store.create({ ...aNatillera({ year: 2027 }) }));

    expect(created.status).toBe('ACTIVE');
    expect(store.all().map(({ year }) => year)).toEqual([2027, 2025]);
    expect(store.selected()?.year).toBe(2027);
  });

  it('forgets everything on reset', async () => {
    await store.load();
    store.select(2024);

    store.reset();

    expect(store.status()).toBe('idle');
    expect(store.all()).toEqual([]);
    expect(store.selected()).toBeNull();
  });
});
