import { AuthUser } from './auth-user';

interface AccessTokenPayload {
  sub?: string;
  email?: string;
  exp?: number;
}

/**
 * Reads the user from an access token payload. The signature is NOT verified here (the API does it on
 * every request); the result is only used to display the session in the UI.
 * @param token - The access token (JWT).
 * @returns The user, or null if the token is missing or malformed.
 */
export function readAccessToken(token: string | null): AuthUser | null {
  if (!token) {
    return null;
  }
  try {
    const encoded = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      Array.from(
        atob(encoded),
        (char) => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`,
      ).join(''),
    );
    const payload = JSON.parse(json) as AccessTokenPayload;
    if (!payload.sub || !payload.email || !payload.exp) {
      return null;
    }
    return { id: payload.sub, email: payload.email, expiresAt: payload.exp * 1000 };
  } catch {
    return null;
  }
}
