export type AppErrorType = 'http' | 'timeout' | 'unknown';

export interface AppError {
  readonly type: AppErrorType;
  readonly message: string;
  readonly statusCode: number;
  /** A stable code the API sends for errors that must be told apart from others with the same status. */
  readonly code?: string;
  readonly requestId: string;
  readonly path: string;
  readonly details?: unknown;
}
