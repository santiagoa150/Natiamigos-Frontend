import { describe, expect, it } from 'vitest';
import { DEFAULT_AUTHENTICATED_URL, safeReturnUrl } from './return-url';

describe('safeReturnUrl', () => {
  it('keeps a path of the app', () => {
    expect(safeReturnUrl('/clientes?desde=consolidado')).toBe('/clientes?desde=consolidado');
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['an empty url', ''],
    ['another site', 'https://evil.example'],
    ['a protocol-relative url', '//evil.example'],
    ['a backslash url', '/\\evil.example'],
    ['a relative path', 'clientes'],
    ['the login itself', '/login?returnUrl=/x'],
  ])('goes home for %s', (_case, url) => {
    expect(safeReturnUrl(url)).toBe(DEFAULT_AUTHENTICATED_URL);
  });
});
