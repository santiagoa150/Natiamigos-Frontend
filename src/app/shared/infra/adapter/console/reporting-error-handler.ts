import { ErrorHandler, Injectable, inject } from '@angular/core';
import { ErrorReporter } from '../../../domain/error/error-reporter';

/**
 * ReportingErrorHandler sends the errors nobody handled (including the browser's global errors and
 * unhandled promise rejections, see provideBrowserGlobalErrorListeners) to the ErrorReporter.
 */
@Injectable()
export class ReportingErrorHandler implements ErrorHandler {
  private readonly reporter = inject(ErrorReporter);

  handleError(error: unknown): void {
    this.reporter.error('App', 'An error was not handled.', error);
  }
}
