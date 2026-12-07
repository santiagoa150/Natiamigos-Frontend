/**
 * NATILLERA_MODULE is the module that gives access to the natilleras: only roles that grant it can
 * see, create or finish them.
 */
export const NATILLERA_MODULE = 'NATILLERA';

/**
 * NatilleraStatus: a natillera is ACTIVE while its year runs and FINISHED once closed. Only one
 * natillera is active at a time.
 */
export type NatilleraStatus = 'ACTIVE' | 'FINISHED';

/**
 * Natillera is the savings group of one year, as returned by the API. Every year a new natillera
 * starts, with its own terms.
 */
export interface Natillera extends NatilleraDraft {
  readonly id: string;
  readonly status: NatilleraStatus;
}

/**
 * NatilleraDraft is the data needed to start a natillera: its year, its terms and the clients that
 * take part in it.
 */
export interface NatilleraDraft {
  readonly year: number;
  /** Fixed fee for running the natillera, in Colombian pesos. */
  readonly managementFee: number;
  /** Minimum contribution each member pays every month, in Colombian pesos. */
  readonly minimumMonthlyContribution: number;
  /** Days to pay the monthly contribution before being fined. */
  readonly penaltyFreeDays: number;
  /** Fine for each week a contribution is late, in Colombian pesos. */
  readonly latePenaltyPerWeek: number;
  /** Interest charged on loans, as a monthly percentage. */
  readonly loanInterestPercentage: number;
  /** The most clients the natillera can have. */
  readonly clientLimit: number;
  /** The clients that take part in the natillera: at least one and at most the limit. */
  readonly clientIds: readonly string[];
}
