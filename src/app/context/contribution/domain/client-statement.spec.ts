import { describe, expect, it } from 'vitest';
import { ClientStatement, statementMonths, statementSummary } from './client-statement';

const statement = (
  year: number,
  status: 'ACTIVE' | 'FINISHED',
  contributions: { month: number; amount: number }[],
): ClientStatement => ({
  natillera: { id: 'n', year, status, minimumMonthlyContribution: 50000 },
  client: { id: 'c', name: 'Ana', phone: null },
  contributions,
});

describe('statementMonths', () => {
  it('tells paid, below the minimum, missing, current and upcoming months apart', () => {
    const months = statementMonths(
      statement(2026, 'ACTIVE', [
        { month: 1, amount: 50000 },
        { month: 2, amount: 20000 },
        { month: 6, amount: 100000 },
      ]),
      new Date(2026, 3, 15),
    );

    expect(months.map(({ state }) => state)).toEqual([
      'paid',
      'below',
      'missing',
      'current',
      'upcoming',
      'paid',
      'upcoming',
      'upcoming',
      'upcoming',
      'upcoming',
      'upcoming',
    ]);
    expect(months.map(({ accumulated }) => accumulated).slice(0, 6)).toEqual([
      50000, 70000, 70000, 70000, 70000, 170000,
    ]);
  });

  it('counts every empty month as missing in a finished natillera or a past year', () => {
    const finished = statementMonths(statement(2026, 'FINISHED', []), new Date(2026, 1, 1));
    const past = statementMonths(statement(2025, 'ACTIVE', []), new Date(2026, 1, 1));

    expect(new Set(finished.map(({ state }) => state))).toEqual(new Set(['missing']));
    expect(new Set(past.map(({ state }) => state))).toEqual(new Set(['missing']));
  });

  it('has no month running in December nor in a natillera of a later year', () => {
    const december = statementMonths(statement(2026, 'ACTIVE', []), new Date(2026, 11, 7));
    const later = statementMonths(statement(2027, 'ACTIVE', []), new Date(2026, 11, 7));

    expect(december.every(({ state }) => state === 'missing')).toBe(true);
    expect(later.every(({ state }) => state === 'upcoming')).toBe(true);
  });
});

describe('statementSummary', () => {
  it('adds up the contributions and counts the months', () => {
    const months = statementMonths(
      statement(2026, 'ACTIVE', [
        { month: 1, amount: 50000 },
        { month: 2, amount: 20000 },
      ]),
      new Date(2026, 3, 15),
    );

    expect(statementSummary(months)).toEqual({
      total: 70000,
      contributedMonths: 2,
      average: 35000,
      belowMinimum: 1,
      missing: 1,
    });
  });

  it('has an average of 0 without contributions', () => {
    const months = statementMonths(statement(2026, 'ACTIVE', []), new Date(2026, 0, 1));
    expect(statementSummary(months).average).toBe(0);
  });
});
