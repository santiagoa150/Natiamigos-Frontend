import { HttpClient, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../../../environments/environment';
import { ErrorReporter } from '../../../domain/error/error-reporter';
import { AppError } from '../../../domain/error/exception';
import { HttpClientAdapter } from './http-client.adapter';

class FakeErrorReporter extends ErrorReporter {
  readonly errors: string[] = [];

  error(source: string, message: string): void {
    this.errors.push(`${source}: ${message}`);
  }

  warn(): void {
    // Not used by the adapter.
  }
}

describe('HttpClientAdapter', () => {
  let adapter: HttpClientAdapter;
  let http: HttpTestingController;
  let reporter: FakeErrorReporter;

  beforeEach(() => {
    vi.useFakeTimers();
    reporter = new FakeErrorReporter();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ErrorReporter, useValue: reporter },
      ],
    });
    adapter = TestBed.inject(HttpClientAdapter);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('fails a request that takes longer than its timeout with a timeout error, and reports it', () => {
    let failure: AppError | undefined;
    adapter
      .get('/slow', { timeoutMs: 5_000 })
      .subscribe({ error: (error: AppError) => (failure = error) });
    const request = http.expectOne(`${environment.API_URL}/slow`);

    vi.advanceTimersByTime(5_000);

    expect(request.cancelled).toBe(true);
    expect(failure).toMatchObject({ type: 'timeout', statusCode: 408, path: '/slow' });
    expect(reporter.errors).toEqual(['HttpClientAdapter: timeout error on /slow']);
  });

  it('waits 30 seconds by default', () => {
    let failure: AppError | undefined;
    adapter.post('/save', {}).subscribe({ error: (error: AppError) => (failure = error) });
    http.expectOne(`${environment.API_URL}/save`);

    vi.advanceTimersByTime(29_999);
    expect(failure).toBeUndefined();
    vi.advanceTimersByTime(1);
    expect(failure?.type).toBe('timeout');
  });

  it('answers a request in time, without passing the timeout on to HttpClient', () => {
    let body: unknown;
    adapter
      .get('/fast', { timeoutMs: 5_000, withCredentials: true, params: { page: 1 } })
      .subscribe((value) => (body = value));
    const request = http.expectOne(`${environment.API_URL}/fast?page=1`);
    expect(request.request.withCredentials).toBe(true);

    request.flush({ ok: true });

    expect(body).toEqual({ ok: true });
    expect(reporter.errors).toEqual([]);
  });

  it('turns an API error into an AppError with its code', () => {
    let failure: AppError | undefined;
    adapter.get('/me/contributions').subscribe({ error: (error: AppError) => (failure = error) });

    http
      .expectOne(`${environment.API_URL}/me/contributions`)
      .flush(
        { message: 'Your user is not linked to a client yet.', code: 'USER_WITHOUT_CLIENT' },
        { status: 404, statusText: 'Not Found' },
      );

    expect(failure).toMatchObject({
      type: 'http',
      statusCode: 404,
      code: 'USER_WITHOUT_CLIENT',
      message: 'Your user is not linked to a client yet.',
    });
  });

  it.each([
    ['PUT', (a: HttpClientAdapter) => a.put('/clients/c1', { name: 'Ana' })],
    ['PATCH', (a: HttpClientAdapter) => a.patch('clients/c1', { name: 'Ana' })],
    ['DELETE', (a: HttpClientAdapter) => a.delete('/clients/c1')],
  ])('sends %s requests to the API', (method, send) => {
    let body: unknown;
    send(adapter).subscribe((value) => (body = value));

    const request = http.expectOne(`${environment.API_URL}/clients/c1`);
    expect(request.request.method).toBe(method);
    request.flush({ ok: true });

    expect(body).toEqual({ ok: true });
  });

  it('keeps the HTTP message and the request id when the API answers without a body', () => {
    let failure: AppError | undefined;
    adapter.get('/clients').subscribe({ error: (error: AppError) => (failure = error) });

    http
      .expectOne(`${environment.API_URL}/clients`)
      .flush(null, { status: 502, statusText: 'Bad Gateway', headers: { 'x-request-id': 'r-1' } });

    expect(failure).toMatchObject({ type: 'http', statusCode: 502, requestId: 'r-1' });
    expect(failure?.code).toBeUndefined();
    expect(failure?.message).toContain('502');
  });
});

describe('HttpClientAdapter with errors that are not HTTP responses', () => {
  const run = (error: unknown) => {
    TestBed.configureTestingModule({
      providers: [
        { provide: HttpClient, useValue: { get: () => throwError(() => error) } },
        { provide: ErrorReporter, useValue: new FakeErrorReporter() },
      ],
    });
    let failure: AppError | undefined;
    TestBed.inject(HttpClientAdapter)
      .get('/x')
      .subscribe({ error: (each: AppError) => (failure = each) });
    return failure;
  };

  it('keeps the message of an Error', () => {
    expect(run(new Error('boom'))).toMatchObject({
      type: 'unknown',
      statusCode: 500,
      message: 'boom',
    });
  });

  it('uses a generic message for anything else', () => {
    const failure = run('weird');

    expect(failure).toMatchObject({
      type: 'unknown',
      statusCode: 500,
      path: '/x',
      details: 'weird',
    });
    expect(failure?.message).toBeTruthy();
  });
});
