import { describe, expect, it } from 'vitest';
import { PhonePipe } from './phone.pipe';

describe('PhonePipe', () => {
  const pipe = new PhonePipe();

  it('groups a Colombian mobile number', () => {
    expect(pipe.transform('3001234567')).toBe('300 123 4567');
  });

  it('keeps the country code apart', () => {
    expect(pipe.transform('+573001234567')).toBe('+57 300 123 4567');
  });

  it('shows other numbers as they are', () => {
    expect(pipe.transform('6041234')).toBe('6041234');
    expect(pipe.transform(null)).toBe('');
  });
});
