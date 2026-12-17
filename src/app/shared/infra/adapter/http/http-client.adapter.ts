import {
  HttpClient,
  HttpContext,
  HttpErrorResponse,
  HttpHeaders,
  HttpParams,
} from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, TimeoutError, catchError, throwError, timeout } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { APP_ERROR_MESSAGES } from '../../../domain/error/app-error.constant';
import { ErrorReporter } from '../../../domain/error/error-reporter';
import { AppError } from '../../../domain/error/exception';

/** How long a request may take before it fails with a timeout error, unless it sets its own. */
const DEFAULT_TIMEOUT_MS = 30_000;

export interface HttpRequestOptions {
  headers?: HttpHeaders | Record<string, string | string[]>;
  params?:
    HttpParams | Record<string, string | number | boolean | readonly (string | number | boolean)[]>;
  context?: HttpContext;
  /** Sends cookies (e.g. the httpOnly refresh token) on cross-origin requests. */
  withCredentials?: boolean;
  /** How long the request may take before it fails with a timeout error; 30 seconds by default. */
  timeoutMs?: number;
}

@Injectable({ providedIn: 'root' })
export class HttpClientAdapter {
  private readonly http = inject(HttpClient);
  private readonly reporter = inject(ErrorReporter);
  private readonly baseUrl = environment.API_URL;

  get<T>(path: string, options?: HttpRequestOptions): Observable<T> {
    return this.execute(
      this.http.get<T>(this.buildUrl(path), this.httpOptions(options)),
      path,
      options,
    );
  }

  post<T>(path: string, body: unknown, options?: HttpRequestOptions): Observable<T> {
    return this.execute(
      this.http.post<T>(this.buildUrl(path), body, this.httpOptions(options)),
      path,
      options,
    );
  }

  put<T>(path: string, body: unknown, options?: HttpRequestOptions): Observable<T> {
    return this.execute(
      this.http.put<T>(this.buildUrl(path), body, this.httpOptions(options)),
      path,
      options,
    );
  }

  patch<T>(path: string, body: unknown, options?: HttpRequestOptions): Observable<T> {
    return this.execute(
      this.http.patch<T>(this.buildUrl(path), body, this.httpOptions(options)),
      path,
      options,
    );
  }

  delete<T>(path: string, options?: HttpRequestOptions): Observable<T> {
    return this.execute(
      this.http.delete<T>(this.buildUrl(path), this.httpOptions(options)),
      path,
      options,
    );
  }

  private buildUrl(path: string): string {
    return `${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  }

  /** The options HttpClient understands: everything but the timeout, which is applied here. */
  private httpOptions(options?: HttpRequestOptions): Omit<HttpRequestOptions, 'timeoutMs'> {
    const httpOptions = { ...options };
    delete httpOptions.timeoutMs;
    return httpOptions;
  }

  private execute<T>(
    request: Observable<T>,
    path: string,
    options?: HttpRequestOptions,
  ): Observable<T> {
    return request.pipe(
      timeout(options?.timeoutMs ?? DEFAULT_TIMEOUT_MS),
      catchError((error: unknown) => {
        const appError = this.mapError(error, path);
        this.logError(appError);
        return throwError(() => appError);
      }),
    );
  }

  private logError(error: AppError): void {
    this.reporter.error('HttpClientAdapter', `${error.type} error on ${error.path}`, error);
  }

  private mapError(error: unknown, path: string): AppError {
    if (error instanceof TimeoutError) {
      return {
        type: 'timeout',
        message: APP_ERROR_MESSAGES.TIMEOUT,
        statusCode: 408,
        requestId: '',
        path,
      };
    }

    if (error instanceof HttpErrorResponse) {
      return {
        type: 'http',
        message: this.extractMessage(error),
        statusCode: error.status,
        code: this.extractCode(error),
        requestId: error.headers.get('x-request-id') ?? '',
        path: error.url ?? path,
        details: error.error,
      };
    }

    return {
      type: 'unknown',
      message: error instanceof Error ? error.message : APP_ERROR_MESSAGES.UNKNOWN,
      statusCode: 500,
      requestId: '',
      path,
      details: error,
    };
  }

  private extractCode(error: HttpErrorResponse): string | undefined {
    const body = error.error as { code?: unknown } | null;
    return typeof body?.code === 'string' ? body.code : undefined;
  }

  private extractMessage(error: HttpErrorResponse): string {
    const body = error.error as { message?: string } | null;
    return body?.message ?? error.message;
  }
}
