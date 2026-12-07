import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpClientAdapter } from '../../../../../shared/infra/adapter/http/http-client.adapter';
import { SystemModule } from '../../../domain/system-module';
import { SystemModuleRepository } from '../../../domain/system-module.repository';

/**
 * HttpSystemModuleRepository is the HTTP implementation of SystemModuleRepository.
 */
@Injectable()
export class HttpSystemModuleRepository extends SystemModuleRepository {
  private readonly http = inject(HttpClientAdapter);

  getEnabled(): Observable<SystemModule[]> {
    return this.http.get<SystemModule[]>('/modules');
  }
}
