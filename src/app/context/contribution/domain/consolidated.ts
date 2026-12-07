/**
 * CONSOLIDATED_MODULE is the module that shows and records the contributions (abonos) of a natillera.
 */
export const CONSOLIDATED_MODULE = 'CONSOLIDATED';

/** A natillera collects contributions every month from January (1) to November (11). */
export const CONTRIBUTION_MONTHS = 11;

/** The largest amount the API accepts for a contribution. */
export const MAX_CONTRIBUTION_AMOUNT = 2_147_483_647;

/** The months a natillera collects contributions, from 1 (January) to 11 (November). */
export const MONTHS: readonly number[] = Array.from(
  { length: CONTRIBUTION_MONTHS },
  (_, i) => i + 1,
);

/**
 * MonthlyContribution is how much a client contributed in a month, as returned by the API.
 */
export interface MonthlyContribution {
  /** From 1 (January) to 11 (November). */
  readonly month: number;
  /** In Colombian pesos. */
  readonly amount: number;
}

/**
 * ConsolidatedClient is a client of the natillera with the contributions it has made.
 */
export interface ConsolidatedClient {
  readonly id: string;
  readonly name: string;
  readonly phone: string | null;
  /** Months without contribution are left out. */
  readonly contributions: readonly MonthlyContribution[];
}

/**
 * Consolidated is the contributions of every client of a natillera, month by month, as returned by
 * the API: the natillera's ledger.
 */
export interface Consolidated {
  readonly natilleraId: string;
  /** Every client of the natillera, ordered by name. */
  readonly clients: readonly ConsolidatedClient[];
}

/**
 * LedgerRow is one client of the ledger, as the sheet shows it: its number and what it contributed
 * each month.
 */
export interface LedgerRow {
  /** The position of the client in the ledger, from 1. It does not change when searching. */
  readonly number: number;
  readonly clientId: string;
  readonly name: string;
  readonly phone: string | null;
  /** The amount of each month, January first; null when the month has no contribution. */
  readonly amounts: readonly (number | null)[];
}

/** Turns what the API returns into the rows of the ledger. */
export function ledgerRows(consolidated: Consolidated): LedgerRow[] {
  return consolidated.clients.map((client, index) => {
    const amounts: (number | null)[] = MONTHS.map(() => null);
    for (const { month, amount } of client.contributions) {
      if (month >= 1 && month <= CONTRIBUTION_MONTHS) {
        amounts[month - 1] = amount;
      }
    }
    return {
      number: index + 1,
      clientId: client.id,
      name: client.name,
      phone: client.phone,
      amounts,
    };
  });
}

/** Changes the amount of one month of one client, leaving every other row as it was. */
export function withAmount(
  rows: readonly LedgerRow[],
  clientId: string,
  month: number,
  amount: number | null,
): LedgerRow[] {
  return rows.map((row) =>
    row.clientId === clientId
      ? { ...row, amounts: row.amounts.map((value, i) => (i === month - 1 ? amount : value)) }
      : row,
  );
}

/** How much a client contributed in the whole natillera. */
export function rowTotal(row: LedgerRow): number {
  return row.amounts.reduce<number>((total, amount) => total + (amount ?? 0), 0);
}

/** How much the clients contributed each month, January first. */
export function monthTotals(rows: readonly LedgerRow[]): number[] {
  return MONTHS.map((month) =>
    rows.reduce((total, row) => total + (row.amounts[month - 1] ?? 0), 0),
  );
}

/** How many clients contributed in a month. */
export function contributorsIn(rows: readonly LedgerRow[], month: number): number {
  return rows.filter((row) => row.amounts[month - 1] !== null).length;
}

/**
 * The month of the natillera that is running today, or null when today is not in its January to
 * November.
 */
export function currentMonth(natilleraYear: number, today: Date): number | null {
  const month = today.getMonth() + 1;
  return today.getFullYear() === natilleraYear && month <= CONTRIBUTION_MONTHS ? month : null;
}

/** Text to compare names ignoring case and accents ("jose" finds "José"). */
export function searchable(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/**
 * Splits pasted text into cells: one line per row and one tab per column, as spreadsheets copy a
 * block of cells. A single value is one row with one cell.
 */
export function pastedCells(text: string): string[][] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  if (lines.length > 1 && lines[lines.length - 1] === '') {
    lines.pop();
  }
  return lines.map((line) => line.split('\t'));
}

/**
 * Reads a pasted cell as an amount of pesos, as written here or in a spreadsheet ("120000",
 * "120.000", "$ 120.000", "120,000.00"). An empty cell, 0 or "$ -" is no contribution (null). Text
 * that is not an amount, e.g. a name, is undefined: it is left out.
 */
export function parsePastedAmount(text: string): number | null | undefined {
  const trimmed = text.trim();
  if (/\p{L}/u.test(trimmed)) {
    return undefined;
  }
  // Cents, as in "120,000.00" or "50.000,5", are dropped: pesos are whole.
  const digits = trimmed.replace(/[.,]\d{1,2}$/, '').replace(/\D/g, '');
  const value = digits === '' ? 0 : Number(digits);
  return value === 0 ? null : value;
}
