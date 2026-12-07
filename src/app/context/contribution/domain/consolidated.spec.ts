import { describe, expect, it } from 'vitest';
import {
  contributorsIn,
  currentMonth,
  ledgerRows,
  monthTotals,
  parsePastedAmount,
  pastedCells,
  rowTotal,
  searchable,
  withAmount,
} from './consolidated';

describe('consolidated', () => {
  const rows = ledgerRows({
    natilleraId: 'n',
    clients: [
      {
        id: 'a',
        name: 'Ana',
        phone: null,
        contributions: [
          { month: 1, amount: 50000 },
          { month: 11, amount: 30000 },
        ],
      },
      { id: 'b', name: 'Beto', phone: '3001234567', contributions: [{ month: 1, amount: 100000 }] },
    ],
  });

  it('lays out the contributions month by month, numbering the clients', () => {
    expect(rows.map(({ number, amounts }) => [number, amounts])).toEqual([
      [1, [50000, null, null, null, null, null, null, null, null, null, 30000]],
      [2, [100000, null, null, null, null, null, null, null, null, null, null]],
    ]);
  });

  it('adds up each client and each month', () => {
    expect(rowTotal(rows[0])).toBe(80000);
    expect(monthTotals(rows)).toEqual([150000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 30000]);
    expect(contributorsIn(rows, 1)).toBe(2);
    expect(contributorsIn(rows, 11)).toBe(1);
  });

  it('changes one cell only', () => {
    const changed = withAmount(rows, 'b', 2, 7000);
    expect(changed[1].amounts.slice(0, 2)).toEqual([100000, 7000]);
    expect(changed[0]).toBe(rows[0]);
    expect(withAmount(changed, 'b', 2, null)[1].amounts[1]).toBeNull();
  });

  it('knows the month running in the natillera, from January to November', () => {
    expect(currentMonth(2026, new Date(2026, 2, 15))).toBe(3);
    expect(currentMonth(2026, new Date(2026, 11, 7))).toBeNull();
    expect(currentMonth(2025, new Date(2026, 2, 15))).toBeNull();
  });

  it('compares names ignoring case and accents', () => {
    expect(searchable('  José ÁLVAREZ ')).toBe('jose alvarez');
  });
});

describe('pasted cells', () => {
  it('splits a block copied from a spreadsheet into rows and columns', () => {
    expect(pastedCells('120000')).toEqual([['120000']]);
    expect(pastedCells('1\t2\r\n3\t4\r\n')).toEqual([
      ['1', '2'],
      ['3', '4'],
    ]);
  });

  it('reads amounts as written here or in a spreadsheet', () => {
    expect(parsePastedAmount('120000')).toBe(120000);
    expect(parsePastedAmount(' $ 120.000 ')).toBe(120000);
    expect(parsePastedAmount('120,000.00')).toBe(120000);
    expect(parsePastedAmount('50.000,5')).toBe(50000);
  });

  it('reads empty cells and zero as no contribution, and leaves text out', () => {
    expect(parsePastedAmount('')).toBeNull();
    expect(parsePastedAmount(' $ - ')).toBeNull();
    expect(parsePastedAmount('0')).toBeNull();
    expect(parsePastedAmount('Ana Gómez')).toBeUndefined();
  });
});
