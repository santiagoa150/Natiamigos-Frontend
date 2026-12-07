import { Observable } from 'rxjs';
import { Natillera, NatilleraDraft } from './natillera';

/**
 * NatilleraRepository is the port to the natilleras API.
 */
export abstract class NatilleraRepository {
  /** Lists every natillera, from the most recent year to the oldest. */
  abstract getAll(): Observable<Natillera[]>;

  /** Starts a natillera; it is created as ACTIVE. */
  abstract create(draft: NatilleraDraft): Observable<Natillera>;

  /** Adds a client to the active natillera; nothing changes if it already takes part in it. */
  abstract addClientToActive(clientId: string): Observable<Natillera>;

  /** Removes a client from the active natillera; nothing changes if it does not take part in it. */
  abstract removeClientFromActive(clientId: string): Observable<Natillera>;
}
