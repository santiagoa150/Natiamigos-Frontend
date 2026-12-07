import { NatilleraStatus } from '../../natillera/domain/natillera';
import { MONTHS, MonthlyContribution } from './consolidated';

/**
 * SAVINGS_MODULE is the module that shows users what the client they are linked to contributed to
 * the active natillera.
 */
export const SAVINGS_MODULE = 'SAVINGS';

/**
 * StatementErrorCodes are the codes the API answers with when a client has no contributions to show.
 */
export const StatementErrorCodes = {
  /** The user is not linked to a client yet. */
  userWithoutClient: 'USER_WITHOUT_CLIENT',
  /** No natillera is active. */
  noActiveNatillera: 'NO_ACTIVE_NATILLERA',
  /** The client does not take part in the natillera. */
  clientNotInNatillera: 'CLIENT_NOT_IN_NATILLERA',
} as const;

/**
 * ClientStatement is what a client contributed to a natillera, month by month, as returned by the
 * API, with the natillera and the client.
 */
export interface ClientStatement {
  readonly natillera: {
    readonly id: string;
    readonly year: number;
    readonly status: NatilleraStatus;
    /** In Colombian pesos. */
    readonly minimumMonthlyContribution: number;
  };
  readonly client: {
    readonly id: string;
    readonly name: string;
    readonly phone: string | null;
  };
  /** Ordered by month; months without contribution are left out. */
  readonly contributions: readonly MonthlyContribution[];
}

/**
 * How a month of the statement stands:
 * - `paid`: it has a contribution of at least the monthly minimum.
 * - `below`: it has a contribution under the monthly minimum.
 * - `missing`: it already passed without a contribution.
 * - `current`: it is the month running today, still without a contribution.
 * - `upcoming`: it has not come yet.
 */
export type StatementMonthState = 'paid' | 'below' | 'missing' | 'current' | 'upcoming';

/** One month of a client's statement. */
export interface StatementMonth {
  /** From 1 (January) to 11 (November). */
  readonly month: number;
  /** Null when the month has no contribution. */
  readonly amount: number | null;
  /** What the client contributed from January to this month. */
  readonly accumulated: number;
  readonly state: StatementMonthState;
}

/** The figures of a client's statement. */
export interface StatementSummary {
  /** What the client contributed in the whole natillera. */
  readonly total: number;
  /** How many months have a contribution. */
  readonly contributedMonths: number;
  /** The average of the contributions made; 0 when there is none. */
  readonly average: number;
  /** How many contributions are under the monthly minimum. */
  readonly belowMinimum: number;
  /** How many months already passed without a contribution. */
  readonly missing: number;
}

/**
 * The eleven months of a client's statement, January first, with how each stands today. Every
 * month of a finished natillera, or of a past year, has already passed.
 */
export function statementMonths(statement: ClientStatement, today: Date): StatementMonth[] {
  const { year, status, minimumMonthlyContribution } = statement.natillera;
  const amounts = new Map(statement.contributions.map(({ month, amount }) => [month, amount]));
  const thisYear = today.getFullYear();
  const thisMonth = today.getMonth() + 1;
  let accumulated = 0;

  return MONTHS.map((month) => {
    const amount = amounts.get(month) ?? null;
    accumulated += amount ?? 0;
    let state: StatementMonthState;
    if (amount !== null) {
      state = amount < minimumMonthlyContribution ? 'below' : 'paid';
    } else if (
      status === 'FINISHED' ||
      year < thisYear ||
      (year === thisYear && month < thisMonth)
    ) {
      state = 'missing';
    } else if (year === thisYear && month === thisMonth) {
      state = 'current';
    } else {
      state = 'upcoming';
    }
    return { month, amount, accumulated, state };
  });
}

/** The figures of a client's statement, from its months. */
export function statementSummary(months: readonly StatementMonth[]): StatementSummary {
  const amounts = months.flatMap(({ amount }) => (amount === null ? [] : [amount]));
  const total = amounts.reduce((sum, amount) => sum + amount, 0);
  return {
    total,
    contributedMonths: amounts.length,
    average: amounts.length === 0 ? 0 : Math.round(total / amounts.length),
    belowMinimum: months.filter(({ state }) => state === 'below').length,
    missing: months.filter(({ state }) => state === 'missing').length,
  };
}
