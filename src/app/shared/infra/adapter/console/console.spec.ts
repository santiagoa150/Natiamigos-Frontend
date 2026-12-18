import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorReporter } from '../../../domain/error/error-reporter';
import { ConsoleErrorReporter } from './console-error-reporter';
import { ReportingErrorHandler } from './reporting-error-handler';

describe('ConsoleErrorReporter', () => {
  const reporter = new ConsoleErrorReporter();

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('writes an error with who reported it', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    reporter.error('ClientsPage', 'The clients could not be loaded.');

    expect(error).toHaveBeenCalledWith('[ClientsPage] The clients could not be loaded.');
  });

  it('writes the error object too, when there is one', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const cause = new Error('offline');

    reporter.error('ClientsPage', 'Failed.', cause);

    expect(error).toHaveBeenCalledWith('[ClientsPage] Failed.', cause);
  });

  it('writes warnings', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    reporter.warn('Store', 'Skipped.');

    expect(warn).toHaveBeenCalledWith('[Store] Skipped.');
  });
});

describe('ReportingErrorHandler', () => {
  it('reports the errors nobody handled', () => {
    const reporter = { error: vi.fn(), warn: vi.fn() };
    TestBed.configureTestingModule({
      providers: [ReportingErrorHandler, { provide: ErrorReporter, useValue: reporter }],
    });
    const cause = new Error('boom');

    TestBed.inject(ReportingErrorHandler).handleError(cause);

    expect(reporter.error).toHaveBeenCalledWith('App', 'An error was not handled.', cause);
  });
});
