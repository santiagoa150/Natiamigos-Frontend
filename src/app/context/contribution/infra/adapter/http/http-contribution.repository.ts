import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { HttpClientAdapter } from '../../../../../shared/infra/adapter/http/http-client.adapter';
import { ClientStatement } from '../../../domain/client-statement';
import { Consolidated } from '../../../domain/consolidated';
import { ContributionRepository } from '../../../domain/contribution.repository';

/**
 * HttpContributionRepository is the HTTP implementation of ContributionRepository.
 */
@Injectable()
export class HttpContributionRepository extends ContributionRepository {
  private readonly http = inject(HttpClientAdapter);

  getConsolidated(natilleraId: string): Observable<Consolidated> {
    return this.http.get<Consolidated>(this.path(natilleraId));
  }

  getStatement(natilleraId: string, clientId: string): Observable<ClientStatement> {
    return this.http.get<ClientStatement>(
      `${this.path(natilleraId)}/${encodeURIComponent(clientId)}`,
    );
  }

  getOwnStatement(): Observable<ClientStatement> {
    return this.http.get<ClientStatement>('/me/contributions');
  }

  record(natilleraId: string, clientId: string, month: number, amount: number): Observable<void> {
    return this.http
      .put<unknown>(this.path(natilleraId, clientId, month), { amount })
      .pipe(map(() => undefined));
  }

  clear(natilleraId: string, clientId: string, month: number): Observable<void> {
    return this.http
      .delete<unknown>(this.path(natilleraId, clientId, month))
      .pipe(map(() => undefined));
  }

  private path(natilleraId: string, clientId?: string, month?: number): string {
    const base = `/natilleras/${encodeURIComponent(natilleraId)}/contributions`;
    return clientId === undefined ? base : `${base}/${encodeURIComponent(clientId)}/${month}`;
  }
}
