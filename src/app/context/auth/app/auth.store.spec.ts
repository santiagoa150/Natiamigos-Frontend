import { TestBed } from '@angular/core/testing';
import { Observable, Subject, firstValueFrom, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aJwt } from '../../../../testing/fakes';
import { AuthRepository } from '../domain/auth.repository';
import { AuthStore } from './auth.store';

const TOKEN = aJwt({ sub: 'u1', email: 'ana@natiamigos.test', exp: 1_800_000_000 });

class FakeAuthRepository extends AuthRepository {
  login = vi.fn((): Observable<string> => of(TOKEN));
  refresh = vi.fn((): Observable<string> => of(TOKEN));
  logout = vi.fn((): Observable<void> => of(undefined));
}

describe('AuthStore', () => {
  let repository: FakeAuthRepository;
  let store: AuthStore;

  beforeEach(() => {
    repository = new FakeAuthRepository();
    TestBed.configureTestingModule({
      providers: [{ provide: AuthRepository, useValue: repository }],
    });
    store = TestBed.inject(AuthStore);
  });

  it('starts without a session', () => {
    expect(store.accessToken()).toBeNull();
    expect(store.user()).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
  });

  it('keeps the access token of a login, in memory', async () => {
    const credentials = { email: 'ana@natiamigos.test', password: 'secret', rememberMe: false };

    await firstValueFrom(store.login(credentials));

    expect(repository.login).toHaveBeenCalledWith(credentials);
    expect(store.accessToken()).toBe(TOKEN);
    expect(store.user()?.email).toBe('ana@natiamigos.test');
    expect(store.isAuthenticated()).toBe(true);
  });

  it('renews the token once for every caller waiting at the same time', async () => {
    const answer = new Subject<string>();
    repository.refresh.mockReturnValue(answer);

    const first = firstValueFrom(store.refresh());
    const second = firstValueFrom(store.refresh());
    answer.next(TOKEN);
    answer.complete();

    expect(await first).toBe(TOKEN);
    expect(await second).toBe(TOKEN);
    expect(repository.refresh).toHaveBeenCalledTimes(1);
    expect(store.accessToken()).toBe(TOKEN);
  });

  it('asks again after a renewal ended', async () => {
    await firstValueFrom(store.refresh());
    await firstValueFrom(store.refresh());

    expect(repository.refresh).toHaveBeenCalledTimes(2);
  });

  it('forgets the session when the token cannot be renewed', async () => {
    await firstValueFrom(store.login({ email: 'a@b.c', password: 'x', rememberMe: false }));
    repository.refresh.mockReturnValue(throwError(() => new Error('expired')));

    await expect(firstValueFrom(store.refresh())).rejects.toThrow('expired');
    expect(store.isAuthenticated()).toBe(false);
  });

  describe('restoreSession', () => {
    it('keeps a session already open without asking the API', async () => {
      await firstValueFrom(store.login({ email: 'a@b.c', password: 'x', rememberMe: false }));

      expect(await store.restoreSession()).toBe(true);
      expect(repository.refresh).not.toHaveBeenCalled();
    });

    it('restores the session with the refresh cookie', async () => {
      expect(await store.restoreSession()).toBe(true);
      expect(store.isAuthenticated()).toBe(true);
    });

    it('says there is no session when the cookie is no longer valid', async () => {
      repository.refresh.mockReturnValue(throwError(() => new Error('401')));

      expect(await store.restoreSession()).toBe(false);
    });
  });

  it('closes the session, even when the API cannot be reached', async () => {
    await firstValueFrom(store.login({ email: 'a@b.c', password: 'x', rememberMe: false }));
    repository.logout.mockReturnValue(throwError(() => new Error('offline')));

    await firstValueFrom(store.logout(), { defaultValue: undefined });

    expect(repository.logout).toHaveBeenCalled();
    expect(store.isAuthenticated()).toBe(false);
  });
});
