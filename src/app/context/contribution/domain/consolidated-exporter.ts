import { LedgerRow } from './consolidated';

/**
 * ConsolidatedExport is the ledger of one natillera, ready to be exported.
 */
export interface ConsolidatedExport {
  readonly natilleraYear: number;
  readonly natilleraActive: boolean;
  readonly minimumMonthlyContribution: number;
  /** Every client, ordered by name. */
  readonly rows: readonly LedgerRow[];
  readonly generatedAt: Date;
}

/**
 * ConsolidatedExporter is the port that turns a natillera's ledger into a file the user downloads.
 */
export abstract class ConsolidatedExporter {
  abstract export(ledger: ConsolidatedExport): Promise<void>;
}
