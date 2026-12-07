import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../../../../../environments/environment';
import { AuthStore } from '../../../app/auth.store';

const withToken = <T>(request: HttpRequest<T>, token: string | null): HttpRequest<T> =>
  token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request;

/**
 * authInterceptor adds the access token to API requests. When the API answers 401 (expired token) it
 * refreshes the token once and retries; if the refresh also fails, the session is over and the user is
 * sent to the login page.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const isApiRequest = request.url.startsWith(environment.API_URL);
  const isAuthRequest = request.url.startsWith(`${environment.API_URL}/auth/`);
  if (!isApiRequest || isAuthRequest) {
    return next(request);
  }

  const store = inject(AuthStore);
  const router = inject(Router);

  return next(withToken(request, store.accessToken())).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        return throwError(() => error);
      }
      return store.refresh().pipe(
        catchError(() => {
          store.clearSession();
          void router.navigate(['/login'], {
            queryParams: { returnUrl: router.url, reason: 'expired' },
          });
          return throwError(() => error);
        }),
        switchMap((token) => next(withToken(request, token))),
      );
    }),
  );
};
