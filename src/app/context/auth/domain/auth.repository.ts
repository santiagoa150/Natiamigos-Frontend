import { Observable } from 'rxjs';
import { LoginCredentials } from './auth-user';

/**
 * AuthRepository is the port to the authentication API. The refresh token never reaches the browser
 * code: the API keeps it in an httpOnly cookie, so these methods only deal with access tokens.
 */
export abstract class AuthRepository {
  /** Logs in, returning a new access token. */
  abstract login(credentials: LoginCredentials): Observable<string>;

  /** Issues a new access token from the refresh token cookie. */
  abstract refresh(): Observable<string>;

  /** Closes the session, clearing the refresh token cookie. */
  abstract logout(): Observable<void>;
}
