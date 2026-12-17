import { Injectable } from '@angular/core';
import { ErrorReporter } from '../../../domain/error/error-reporter';

/**
 * ConsoleErrorReporter writes the reported errors to the browser console.
 */
@Injectable()
export class ConsoleErrorReporter extends ErrorReporter {
  error(source: string, message: string, error?: unknown): void {
    if (error === undefined) {
      console.error(`[${source}] ${message}`);
    } else {
      console.error(`[${source}] ${message}`, error);
    }
  }

  warn(source: string, message: string): void {
    console.warn(`[${source}] ${message}`);
  }
}
