/**
 * ErrorReporter is where the app reports what went wrong, instead of writing to the console from
 * each component. Today it writes to the console (ConsoleErrorReporter); an error-tracking service
 * plugs in here by providing another implementation in app.config.ts.
 */
export abstract class ErrorReporter {
  /**
   * Reports an error.
   * @param source - Who reports it, e.g. "ClientsPage".
   * @param message - What could not be done.
   * @param error - The error itself, when there is one.
   */
  abstract error(source: string, message: string, error?: unknown): void;

  /**
   * Reports something unexpected that the app could still handle.
   * @param source - Who reports it.
   * @param message - What happened.
   */
  abstract warn(source: string, message: string): void;
}
