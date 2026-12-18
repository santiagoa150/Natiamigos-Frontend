import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { FakeHttp, aNatillera, fakeHttp } from '../../../../../../testing/fakes';
import { HttpClientAdapter } from '../../../../../shared/infra/adapter/http/http-client.adapter';
import { HttpNatilleraRepository } from './http-natillera.repository';

describe('HttpNatilleraRepository', () => {
  const natillera = aNatillera();
  let http: FakeHttp;
  let repository: HttpNatilleraRepository;

  beforeEach(() => {
    http = fakeHttp();
    TestBed.configureTestingModule({
      providers: [HttpNatilleraRepository, { provide: HttpClientAdapter, useValue: http }],
    });
    repository = TestBed.inject(HttpNatilleraRepository);
  });

  it('lists the natilleras', async () => {
    http.get.mockReturnValue(of([natillera]));

    expect(await firstValueFrom(repository.getAll())).toEqual([natillera]);
    expect(http.get).toHaveBeenCalledWith('/natilleras');
  });

  it('creates a natillera', async () => {
    http.post.mockReturnValue(of(natillera));

    expect(await firstValueFrom(repository.create(natillera))).toBe(natillera);
    expect(http.post).toHaveBeenCalledWith('/natilleras', natillera);
  });

  it('adds a client to the active natillera, escaping its id', async () => {
    http.put.mockReturnValue(of(natillera));

    await firstValueFrom(repository.addClientToActive('a/b'));

    expect(http.put).toHaveBeenCalledWith('/natilleras/active/clients/a%2Fb', {});
  });

  it('removes a client from the active natillera', async () => {
    http.delete.mockReturnValue(of(natillera));

    await firstValueFrom(repository.removeClientFromActive('c1'));

    expect(http.delete).toHaveBeenCalledWith('/natilleras/active/clients/c1');
  });
});
