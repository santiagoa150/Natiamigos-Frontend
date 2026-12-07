import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { HttpClientAdapter } from '../../../../../shared/infra/adapter/http/http-client.adapter';
import { AuthRepository } from '../../../domain/auth.repository';
import { LoginCredentials } from '../../../domain/auth-user';

interface AccessTokenResponse {
  accessToken: string;
}

/**
 * HttpAuthRepository is the HTTP implementation of AuthRepository. Every call sends credentials so the
 * browser stores and sends the httpOnly refresh token cookie.
 */
@Injectable()
export class HttpAuthRepository extends AuthRepository {
  private readonly http = inject(HttpClientAdapter);

  login(credentials: LoginCredentials): Observable<string> {
    return this.http
      .post<AccessTokenResponse>('/auth/login', credentials, { withCredentials: true })
      .pipe(map((response) => response.accessToken));
  }

  refresh(): Observable<string> {
    return this.http
      .post<AccessTokenResponse>('/auth/refresh-token', {}, { withCredentials: true })
      .pipe(map((response) => response.accessToken));
  }

  logout(): Observable<void> {
    return this.http
      .post<unknown>('/auth/logout', {}, { withCredentials: true })
      .pipe(map(() => undefined));
  }
}
