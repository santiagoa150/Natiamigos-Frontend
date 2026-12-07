import { Injectable, computed, inject, signal } from '@angular/core';
import {
  Observable,
  catchError,
  finalize,
  firstValueFrom,
  map,
  of,
  shareReplay,
  tap,
  throwError,
} from 'rxjs';
import { AuthRepository } from '../domain/auth.repository';
import { LoginCredentials } from '../domain/auth-user';
import { readAccessToken } from '../domain/access-token';

/**
 * AuthStore holds the session. The access token lives only in memory (never in localStorage), so a
 * script injected into the page cannot read a persisted token; after a reload the session is restored
 * from the httpOnly refresh token cookie.
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly repository = inject(AuthRepository);

  private readonly token = signal<string | null>(null);
  private refreshInFlight: Observable<string> | null = null;

  readonly accessToken = this.token.asReadonly();
  readonly user = computed(() => readAccessToken(this.token()));
  readonly isAuthenticated = computed(() => this.user() !== null);

  login(credentials: LoginCredentials): Observable<void> {
    return this.repository.login(credentials).pipe(
      tap((token) => this.token.set(token)),
      map(() => undefined),
    );
  }

  /**
   * Requests a new access token. Concurrent callers share the same request, so several requests
   * failing with 401 at once trigger a single refresh.
   */
  refresh(): Observable<string> {
    this.refreshInFlight ??= this.repository.refresh().pipe(
      tap((token) => this.token.set(token)),
      catchError((error: unknown) => {
        this.token.set(null);
        return throwError(() => error);
      }),
      finalize(() => (this.refreshInFlight = null)),
      shareReplay(1),
    );
    return this.refreshInFlight;
  }

  /**
   * Makes sure there is a session, restoring it from the refresh token cookie when needed.
   * @returns Whether the user is authenticated.
   */
  async restoreSession(): Promise<boolean> {
    if (this.isAuthenticated()) {
      return true;
    }
    return firstValueFrom(
      this.refresh().pipe(
        map(() => true),
        catchError(() => of(false)),
      ),
    );
  }

  logout(): Observable<void> {
    return this.repository.logout().pipe(
      catchError(() => of(undefined)),
      finalize(() => this.clearSession()),
    );
  }

  clearSession(): void {
    this.token.set(null);
  }
}
