import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { FakeHttp, fakeHttp } from '../../../../../../testing/fakes';
import { HttpClientAdapter } from '../../../../../shared/infra/adapter/http/http-client.adapter';
import { HttpAuthRepository } from './http-auth.repository';

describe('HttpAuthRepository', () => {
  let http: FakeHttp;
  let repository: HttpAuthRepository;

  beforeEach(() => {
    http = fakeHttp();
    TestBed.configureTestingModule({
      providers: [HttpAuthRepository, { provide: HttpClientAdapter, useValue: http }],
    });
    repository = TestBed.inject(HttpAuthRepository);
  });

  it('logs in with the cookie of the refresh token, answering the access token', async () => {
    http.post.mockReturnValue(of({ accessToken: 'token' }));
    const credentials = { email: 'a@b.c', password: 'x', rememberMe: true };

    expect(await firstValueFrom(repository.login(credentials))).toBe('token');
    expect(http.post).toHaveBeenCalledWith('/auth/login', credentials, { withCredentials: true });
  });

  it('renews the access token with the cookie', async () => {
    http.post.mockReturnValue(of({ accessToken: 'renewed' }));

    expect(await firstValueFrom(repository.refresh())).toBe('renewed');
    expect(http.post).toHaveBeenCalledWith('/auth/refresh-token', {}, { withCredentials: true });
  });

  it('logs out, clearing the cookie', async () => {
    http.post.mockReturnValue(of({ success: true }));

    expect(await firstValueFrom(repository.logout())).toBeUndefined();
    expect(http.post).toHaveBeenCalledWith('/auth/logout', {}, { withCredentials: true });
  });
});
