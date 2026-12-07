import { Observable } from 'rxjs';
import { ClientStatement } from './client-statement';
import { Consolidated } from './consolidated';

/**
 * ContributionRepository is the port to the contributions API.
 */
export abstract class ContributionRepository {
  /** Lists every client of a natillera with its contributions, month by month. */
  abstract getConsolidated(natilleraId: string): Observable<Consolidated>;

  /** What a client contributed to a natillera, month by month, with the natillera and the client. */
  abstract getStatement(natilleraId: string, clientId: string): Observable<ClientStatement>;

  /**
   * What the client the signed-in user is linked to contributed to the active natillera. Fails
   * with one of the StatementErrorCodes when there is nothing to show.
   */
  abstract getOwnStatement(): Observable<ClientStatement>;

  /** Records how much a client contributed in a month, replacing the amount it had. */
  abstract record(
    natilleraId: string,
    clientId: string,
    month: number,
    amount: number,
  ): Observable<void>;

  /** Leaves a month of a client without contribution; nothing changes if it had none. */
  abstract clear(natilleraId: string, clientId: string, month: number): Observable<void>;
}
