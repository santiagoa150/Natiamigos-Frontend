import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpClientAdapter } from '../../../../../shared/infra/adapter/http/http-client.adapter';
import { Client, ClientDraft, ClientPage, ClientQuery } from '../../../domain/client';
import { ClientRepository } from '../../../domain/client.repository';

/**
 * HttpClientRepository is the HTTP implementation of ClientRepository.
 */
@Injectable()
export class HttpClientRepository extends ClientRepository {
  private readonly http = inject(HttpClientAdapter);

  getById(id: string): Observable<Client> {
    return this.http.get<Client>(`/clients/${encodeURIComponent(id)}`);
  }

  search(query: ClientQuery): Observable<ClientPage> {
    const params: Record<string, string | number> = {
      page: query.page,
      pageSize: query.pageSize,
    };
    if (query.search) {
      params['search'] = query.search;
    }
    if (query.natilleraId) {
      params['natilleraId'] = query.natilleraId;
    }
    return this.http.get<ClientPage>('/clients', { params });
  }

  create(draft: ClientDraft, joinActiveNatillera = false): Observable<Client> {
    return this.http.post<Client>(
      '/clients',
      joinActiveNatillera ? { ...draft, joinActiveNatillera } : draft,
    );
  }

  update(id: string, draft: ClientDraft): Observable<Client> {
    return this.http.put<Client>(`/clients/${encodeURIComponent(id)}`, draft);
  }
}
