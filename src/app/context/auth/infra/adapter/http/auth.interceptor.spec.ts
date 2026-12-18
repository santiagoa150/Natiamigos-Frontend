import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, Subject, firstValueFrom, of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../../../../environments/environment';
import { AuthStore } from '../../../app/auth.store';
import { authInterceptor } from './auth.interceptor';

const API = environment.API_URL;

describe('authInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let navigate: ReturnType<typeof vi.spyOn>;
  const store = {
    accessToken: vi.fn<() => string | null>(),
    refresh: vi.fn<() => Observable<string>>(),
    clearSession: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    store.accessToken.mockReturnValue('old-token');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthStore, useValue: store },
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    controller.verify();
  });

  it('sends the access token to the API', async () => {
    const response = firstValueFrom(http.get(`${API}/clients`));

    const request = controller.expectOne(`${API}/clients`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer old-token');
    request.flush({ items: [] });
    expect(await response).toEqual({ items: [] });
  });

  it('sends requests without a token while there is no session', () => {
    store.accessToken.mockReturnValue(null);

    http.get(`${API}/clients`).subscribe();

    expect(controller.expectOne(`${API}/clients`).request.headers.has('Authorization')).toBe(false);
  });

  it.each([
    ['other sites', 'https://fonts.example/font.css'],
    ['the auth endpoints, which use the cookie', `${API}/auth/refresh-token`],
  ])('leaves alone the requests to %s', (_case, url) => {
    http.get(url).subscribe();

    expect(controller.expectOne(url).request.headers.has('Authorization')).toBe(false);
  });

  it('renews the token once on a 401 and sends the request again', async () => {
    store.refresh.mockReturnValue(of('new-token'));
    const response = firstValueFrom(http.get(`${API}/clients`));

    controller.expectOne(`${API}/clients`).flush(null, { status: 401, statusText: 'Unauthorized' });
    const retry = controller.expectOne(`${API}/clients`);
    expect(retry.request.headers.get('Authorization')).toBe('Bearer new-token');
    retry.flush({ ok: true });

    expect(await response).toEqual({ ok: true });
    expect(store.refresh).toHaveBeenCalledTimes(1);
  });

  it('sends the user to the login when the token cannot be renewed', async () => {
    store.refresh.mockReturnValue(throwError(() => new Error('expired')));
    const response = firstValueFrom(http.get(`${API}/clients`));

    controller.expectOne(`${API}/clients`).flush(null, { status: 401, statusText: 'Unauthorized' });

    await expect(response).rejects.toMatchObject({ status: 401 });
    expect(store.clearSession).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { returnUrl: '/', reason: 'expired' },
    });
  });

  it('lets other errors through without renewing', async () => {
    const response = firstValueFrom(http.get(`${API}/clients`));

    controller.expectOne(`${API}/clients`).flush(null, { status: 500, statusText: 'Server Error' });

    await expect(response).rejects.toMatchObject({ status: 500 });
    expect(store.refresh).not.toHaveBeenCalled();
  });

  it('lets errors that are not HTTP responses through', async () => {
    const failure = new Subject<never>();
    const response = firstValueFrom(http.get(`${API}/clients`));

    controller.expectOne(`${API}/clients`).error(new ProgressEvent('error'));
    failure.complete();

    await expect(response).rejects.toMatchObject({ status: 0 });
    expect(store.refresh).not.toHaveBeenCalled();
  });
});
