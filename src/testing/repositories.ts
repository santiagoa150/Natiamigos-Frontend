import { Observable, defer, of, throwError } from 'rxjs';
import {
  Client,
  ClientDraft,
  ClientPage,
  ClientQuery,
  compareByName,
  matchesSearch,
} from '../app/context/client/domain/client';
import { ClientRepository } from '../app/context/client/domain/client.repository';
import { Natillera, NatilleraDraft } from '../app/context/natillera/domain/natillera';
import { NatilleraRepository } from '../app/context/natillera/domain/natillera.repository';
import { AppError } from '../app/shared/domain/error/exception';

/** An AppError as the HttpClientAdapter gives it, with the given status. */
export function anAppError(statusCode: number, changes: Partial<AppError> = {}): AppError {
  return { type: 'http', message: 'Failed', statusCode, requestId: 'r-1', path: '/x', ...changes };
}

/** A failing answer, for `mockReturnValueOnce` and the like. */
export function failWith<T>(statusCode: number, changes: Partial<AppError> = {}): Observable<T> {
  return throwError(() => anAppError(statusCode, changes));
}

/**
 * InMemoryClientRepository keeps the clients in memory and answers the way the API does: searches by
 * name or phone, filters by natillera and orders by name.
 */
export class InMemoryClientRepository extends ClientRepository {
  /** The clients of each natillera, by natillera id. */
  readonly members = new Map<string, string[]>();
  private nextId = 1;

  constructor(public clients: Client[] = []) {
    super();
  }

  getById(id: string): Observable<Client> {
    return defer(() => {
      const client = this.clients.find((each) => each.id === id);
      return client ? of(client) : throwError(() => anAppError(404));
    });
  }

  search(query: ClientQuery): Observable<ClientPage> {
    return defer(() => {
      const members = query.natilleraId ? (this.members.get(query.natilleraId) ?? []) : null;
      const found = this.clients
        .filter((client) => members === null || members.includes(client.id))
        .filter((client) => matchesSearch(client, query.search ?? ''))
        .sort(compareByName);
      const start = (query.page - 1) * query.pageSize;
      return of({
        items: found.slice(start, start + query.pageSize),
        total: found.length,
        page: query.page,
        pageSize: query.pageSize,
      });
    });
  }

  create(draft: ClientDraft): Observable<Client> {
    return defer(() => {
      const client = { id: `new-${this.nextId++}`, ...draft };
      this.clients.push(client);
      return of(client);
    });
  }

  update(id: string, draft: ClientDraft): Observable<Client> {
    return defer(() => {
      const client = { id, ...draft };
      this.clients = this.clients.map((each) => (each.id === id ? client : each));
      return of(client);
    });
  }
}

/** InMemoryNatilleraRepository keeps the natilleras in memory. */
export class InMemoryNatilleraRepository extends NatilleraRepository {
  constructor(public natilleras: Natillera[] = []) {
    super();
  }

  getAll(): Observable<Natillera[]> {
    return defer(() => of(this.natilleras));
  }

  create(draft: NatilleraDraft): Observable<Natillera> {
    return defer(() => {
      const natillera: Natillera = { ...draft, id: `natillera-${draft.year}`, status: 'ACTIVE' };
      this.natilleras = [...this.natilleras, natillera];
      return of(natillera);
    });
  }

  addClientToActive(clientId: string): Observable<Natillera> {
    return this.changeActive((ids) => [...ids, clientId]);
  }

  removeClientFromActive(clientId: string): Observable<Natillera> {
    return this.changeActive((ids) => ids.filter((id) => id !== clientId));
  }

  private changeActive(
    change: (ids: readonly string[]) => readonly string[],
  ): Observable<Natillera> {
    return defer(() => {
      const active = this.natilleras.find((each) => each.status === 'ACTIVE');
      if (!active) {
        return throwError(() => anAppError(404));
      }
      const changed = { ...active, clientIds: change(active.clientIds) };
      this.natilleras = this.natilleras.map((each) => (each === active ? changed : each));
      return of(changed);
    });
  }
}
