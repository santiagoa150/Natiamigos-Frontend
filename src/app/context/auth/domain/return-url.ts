/** The root route sends each user to its role's default module (see defaultModuleGuard). */
export const DEFAULT_AUTHENTICATED_URL = '/';

/**
 * Returns the URL to go to after logging in, accepting only internal paths so a crafted
 * `?returnUrl=https://evil.example` link cannot send the user to another site (open redirect).
 * @param url - The requested return URL.
 */
export function safeReturnUrl(url: string | null | undefined): string {
  if (!url || !url.startsWith('/') || url.startsWith('//') || url.startsWith('/\\')) {
    return DEFAULT_AUTHENTICATED_URL;
  }
  return url.startsWith('/login') ? DEFAULT_AUTHENTICATED_URL : url;
}
