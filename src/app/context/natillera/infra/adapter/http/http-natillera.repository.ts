import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpClientAdapter } from '../../../../../shared/infra/adapter/http/http-client.adapter';
import { Natillera, NatilleraDraft } from '../../../domain/natillera';
import { NatilleraRepository } from '../../../domain/natillera.repository';

/**
 * HttpNatilleraRepository is the HTTP implementation of NatilleraRepository.
 */
@Injectable()
export class HttpNatilleraRepository extends NatilleraRepository {
  private readonly http = inject(HttpClientAdapter);

  getAll(): Observable<Natillera[]> {
    return this.http.get<Natillera[]>('/natilleras');
  }

  create(draft: NatilleraDraft): Observable<Natillera> {
    return this.http.post<Natillera>('/natilleras', draft);
  }

  addClientToActive(clientId: string): Observable<Natillera> {
    return this.http.put<Natillera>(
      `/natilleras/active/clients/${encodeURIComponent(clientId)}`,
      {},
    );
  }

  removeClientFromActive(clientId: string): Observable<Natillera> {
    return this.http.delete<Natillera>(
      `/natilleras/active/clients/${encodeURIComponent(clientId)}`,
    );
  }
}
