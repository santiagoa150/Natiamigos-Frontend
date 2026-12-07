import { Injectable, inject } from '@angular/core';
import { EMPTY, Observable, expand, map, reduce } from 'rxjs';
import { Client, MAX_CLIENT_PAGE_SIZE } from '../domain/client';
import { ClientRepository } from '../domain/client.repository';

/**
 * ClientDirectory answers questions about the clients that need more than one page of the API.
 */
@Injectable({ providedIn: 'root' })
export class ClientDirectory {
  private readonly repository = inject(ClientRepository);

  /**
   * Every client that takes part in a natillera, ordered by name. A natillera has at most its client
   * limit, so the pages are read one after the other until the last one.
   */
  allOfNatillera(natilleraId: string): Observable<Client[]> {
    const pageOf = (page: number) =>
      this.repository.search({ page, pageSize: MAX_CLIENT_PAGE_SIZE, natilleraId });
    return pageOf(1).pipe(
      expand((result) =>
        result.page * result.pageSize < result.total ? pageOf(result.page + 1) : EMPTY,
      ),
      map((result) => result.items),
      reduce<readonly Client[], Client[]>((all, items) => [...all, ...items], []),
    );
  }
}
