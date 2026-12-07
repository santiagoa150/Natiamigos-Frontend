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
}
