import { describe, expect, it } from 'vitest';
import { Client, compareByName, isValidPhone, matchesSearch } from './client';

const maria: Client = { id: '1', name: 'María Gómez', phone: '3001234567' };
const ana: Client = { id: '2', name: 'ana', phone: null };
const zoe: Client = { id: '3', name: 'Zoe', phone: null };

describe('client', () => {
  it('validates phones like the API, ignoring separators', () => {
    expect(isValidPhone('300 123-45.67')).toBe(true);
    expect(isValidPhone('+57 (300) 123 4567')).toBe(true);
    expect(isValidPhone('12-34')).toBe(false);
    expect(isValidPhone('300abc4567')).toBe(false);
  });

  it('matches the name ignoring case and accents, and the phone by its digits', () => {
    expect(matchesSearch(maria, 'maria')).toBe(true);
    expect(matchesSearch(maria, 'GÓM')).toBe(true);
    expect(matchesSearch(maria, '123 45')).toBe(true);
    expect(matchesSearch(maria, 'pedro')).toBe(false);
    expect(matchesSearch(ana, '  ')).toBe(true);
  });

  it('orders by name ignoring case', () => {
    expect([zoe, maria, ana].sort(compareByName).map(({ name }) => name)).toEqual([
      'ana',
      'María Gómez',
      'Zoe',
    ]);
  });
});
