import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { FakeHttp, aClient, fakeHttp } from '../../../../../../testing/fakes';
import { HttpClientAdapter } from '../../../../../shared/infra/adapter/http/http-client.adapter';
import { HttpClientRepository } from './http-client.repository';

describe('HttpClientRepository', () => {
  const client = aClient();
  let http: FakeHttp;
  let repository: HttpClientRepository;

  beforeEach(() => {
    http = fakeHttp();
    TestBed.configureTestingModule({
      providers: [HttpClientRepository, { provide: HttpClientAdapter, useValue: http }],
    });
    repository = TestBed.inject(HttpClientRepository);
  });

  it('finds a client by its id, escaping it', async () => {
    http.get.mockReturnValue(of(client));

    expect(await firstValueFrom(repository.getById('a/b'))).toBe(client);
    expect(http.get).toHaveBeenCalledWith('/clients/a%2Fb');
  });

  it('lists a page of clients, sending only the filters given', async () => {
    await firstValueFrom(repository.search({ page: 2, pageSize: 20 }));
    await firstValueFrom(
      repository.search({ page: 1, pageSize: 8, search: 'ana', natilleraId: 'n1' }),
    );

    expect(http.get).toHaveBeenNthCalledWith(1, '/clients', { params: { page: 2, pageSize: 20 } });
    expect(http.get).toHaveBeenNthCalledWith(2, '/clients', {
      params: { page: 1, pageSize: 8, search: 'ana', natilleraId: 'n1' },
    });
  });

  it('registers a client, joining the active natillera only when asked', async () => {
    const draft = { name: 'Ana', phone: null };

    await firstValueFrom(repository.create(draft));
    await firstValueFrom(repository.create(draft, true));

    expect(http.post).toHaveBeenNthCalledWith(1, '/clients', draft);
    expect(http.post).toHaveBeenNthCalledWith(2, '/clients', {
      ...draft,
      joinActiveNatillera: true,
    });
  });

  it('changes a client', async () => {
    const draft = { name: 'Ana', phone: '3001234567' };

    await firstValueFrom(repository.update('c1', draft));

    expect(http.put).toHaveBeenCalledWith('/clients/c1', draft);
  });
});
