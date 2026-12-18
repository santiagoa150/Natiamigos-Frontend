import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { fakeHttp } from '../../../../../../testing/fakes';
import { HttpClientAdapter } from '../../../../../shared/infra/adapter/http/http-client.adapter';
import { HttpSystemModuleRepository } from './http-system-module.repository';

describe('HttpSystemModuleRepository', () => {
  it('lists the enabled modules', async () => {
    const http = fakeHttp();
    const modules = [{ name: 'CLIENTS', icon: 'users', enabled: true, isDefault: true }];
    http.get.mockReturnValue(of(modules));
    TestBed.configureTestingModule({
      providers: [HttpSystemModuleRepository, { provide: HttpClientAdapter, useValue: http }],
    });

    expect(await firstValueFrom(TestBed.inject(HttpSystemModuleRepository).getEnabled())).toBe(
      modules,
    );
    expect(http.get).toHaveBeenCalledWith('/modules');
  });
});
