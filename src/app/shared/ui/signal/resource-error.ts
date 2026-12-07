import { AppError } from '../../domain/error/exception';

/**
 * The AppError a resource failed with. A resource wraps a failure that is not an `Error`, as an
 * AppError is, and keeps it as the wrapper's `cause`.
 */
export function resourceAppError(error: unknown): AppError | undefined {
  const failure = error instanceof Error && error.cause !== undefined ? error.cause : error;
  return failure && typeof failure === 'object' && 'statusCode' in failure
    ? (failure as AppError)
    : undefined;
}
