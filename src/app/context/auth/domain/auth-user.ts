/**
 * AuthUser is the authenticated user, as read from the access token.
 */
export interface AuthUser {
  readonly id: string;
  readonly email: string;
  /** Epoch milliseconds at which the access token expires. */
  readonly expiresAt: number;
}

/**
 * LoginCredentials are the data the user types to log in.
 */
export interface LoginCredentials {
  readonly email: string;
  readonly password: string;
  /** Keep the session after the browser is closed. */
  readonly rememberMe: boolean;
}
