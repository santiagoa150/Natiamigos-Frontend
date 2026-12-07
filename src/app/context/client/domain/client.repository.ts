import { Observable } from 'rxjs';
import { Client, ClientDraft, ClientPage, ClientQuery } from './client';

/**
 * ClientRepository is the port to the clients API.
 */
export abstract class ClientRepository {
  /** Finds a client by its identifier. */
  abstract getById(id: string): Observable<Client>;

  /** Lists one page of clients, ordered by name. */
  abstract search(query: ClientQuery): Observable<ClientPage>;

  /**
   * Registers a client and, with `joinActiveNatillera`, adds it to the active natillera too. If it
   * cannot join it (there is none, or it is full) the client is not registered.
   */
  abstract create(draft: ClientDraft, joinActiveNatillera?: boolean): Observable<Client>;

  /** Changes the name and the phone of a client; a null phone removes it. */
  abstract update(id: string, draft: ClientDraft): Observable<Client>;
}
