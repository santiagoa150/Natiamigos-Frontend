import { describe, expect, it } from 'vitest';
import { NumberFormat, caretAfterClean, cleanNumber, formatNumber } from './number-input.format';

const money: NumberFormat = { decimals: 0, grouping: true, maxIntegerDigits: 10 };
const percentage: NumberFormat = { decimals: 2, grouping: false, maxIntegerDigits: 3 };
const days: NumberFormat = { decimals: 0, grouping: false, maxIntegerDigits: 2 };

describe('cleanNumber', () => {
  it('drops leading zeros', () => {
    expect(cleanNumber('00005000', money)).toEqual({ text: '5.000', value: 5000 });
    expect(cleanNumber('000', money)).toEqual({ text: '0', value: 0 });
  });

  it('groups thousands with dots while typing', () => {
    expect(cleanNumber('1500000', money)).toEqual({ text: '1.500.000', value: 1500000 });
    expect(cleanNumber('1.5000', money)).toEqual({ text: '15.000', value: 15000 });
  });

  it('ignores letters, signs, exponents and symbols', () => {
    expect(cleanNumber('-1e5', money)).toEqual({ text: '15', value: 15 });
    expect(cleanNumber('$ 50.000', money)).toEqual({ text: '50.000', value: 50000 });
  });

  it('does not accept decimals in whole amounts', () => {
    expect(cleanNumber('100,5', money)).toEqual({ text: '1.005', value: 1005 });
  });

  it('accepts one decimal separator and at most the allowed decimals', () => {
    expect(cleanNumber('2,5', percentage)).toEqual({ text: '2,5', value: 2.5 });
    expect(cleanNumber('2.75', percentage)).toEqual({ text: '2,75', value: 2.75 });
    expect(cleanNumber('2,756', percentage)).toEqual({ text: '2,75', value: 2.75 });
    expect(cleanNumber('2,5,1', percentage)).toEqual({ text: '2,51', value: 2.51 });
    expect(cleanNumber(',5', percentage)).toEqual({ text: '0,5', value: 0.5 });
    expect(cleanNumber('012,5', percentage)).toEqual({ text: '12,5', value: 12.5 });
    expect(cleanNumber('3,', percentage)).toEqual({ text: '3,', value: 3 });
  });

  it('limits the integer digits', () => {
    expect(cleanNumber('123', days)).toEqual({ text: '12', value: 12 });
  });

  it('is empty when there are no digits', () => {
    expect(cleanNumber('abc', money)).toEqual({ text: '', value: null });
  });
});

describe('formatNumber', () => {
  it('shows amounts with thousands separators and percentages with a decimal comma', () => {
    expect(formatNumber(50000, money)).toBe('50.000');
    expect(formatNumber(2.5, percentage)).toBe('2,5');
    expect(formatNumber(12, percentage)).toBe('12');
    expect(formatNumber(null, money)).toBe('');
  });
});

describe('caretAfterClean', () => {
  it('keeps the caret after the typed digit when a separator is added', () => {
    // "1500|" + "0" → "15.000|"
    expect(caretAfterClean('15000', 5, money)).toBe(6);
    // Typing "9" at the start of "5.000": "9|5.000" → "9|5.000"
    expect(caretAfterClean('95.000', 1, money)).toBe(1);
  });
});
