import { describe, expect, it } from 'vitest';
import { aJwt } from '../../../../testing/fakes';
import { readAccessToken } from './access-token';

describe('readAccessToken', () => {
  it('reads the user and when the token expires', () => {
    const token = aJwt({ sub: 'u1', email: 'ana@natiamigos.test', exp: 1_800_000_000 });

    expect(readAccessToken(token)).toEqual({
      id: 'u1',
      email: 'ana@natiamigos.test',
      expiresAt: 1_800_000_000_000,
    });
  });

  it('reads payloads with non-ASCII text', () => {
    const payload = JSON.stringify({ sub: 'u1', email: 'peña@natiamigos.test', exp: 1 });
    const encoded = btoa(String.fromCharCode(...new TextEncoder().encode(payload)))
      .replace(/=+$/, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');

    expect(readAccessToken(`h.${encoded}.s`)?.email).toBe('peña@natiamigos.test');
  });

  it.each([
    ['no token', null],
    ['an empty token', ''],
    ['a token without payload', 'abc'],
    ['a payload that is not JSON', 'h.bm90IGpzb24.s'],
    ['a payload without subject', aJwt({ email: 'a@b.c', exp: 1 })],
    ['a payload without email', aJwt({ sub: 'u1', exp: 1 })],
    ['a payload without expiry', aJwt({ sub: 'u1', email: 'a@b.c' })],
  ])('gives no user for %s', (_case, token) => {
    expect(readAccessToken(token)).toBeNull();
  });
});
