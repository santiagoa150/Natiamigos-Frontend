import { describe, expect, it } from 'vitest';
import { AppError } from '../../domain/error/exception';
import { resourceAppError } from './resource-error';

const appError: AppError = {
  type: 'http',
  message: 'Not found',
  statusCode: 404,
  code: 'X',
  requestId: 'r',
  path: '/clients/x',
};

describe('resourceAppError', () => {
  it('unwraps the AppError a resource keeps as the cause', () => {
    expect(resourceAppError(new Error('wrapped', { cause: appError }))).toBe(appError);
  });

  it('takes an AppError as it is', () => {
    expect(resourceAppError(appError)).toBe(appError);
  });

  it('ignores other errors', () => {
    expect(resourceAppError(new Error('boom'))).toBeUndefined();
    expect(resourceAppError(undefined)).toBeUndefined();
  });
});
