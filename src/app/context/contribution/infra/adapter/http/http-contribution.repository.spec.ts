import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { FakeHttp, aStatement, fakeHttp } from '../../../../../../testing/fakes';
import { HttpClientAdapter } from '../../../../../shared/infra/adapter/http/http-client.adapter';
import { HttpContributionRepository } from './http-contribution.repository';

describe('HttpContributionRepository', () => {
  let http: FakeHttp;
  let repository: HttpContributionRepository;

  beforeEach(() => {
    http = fakeHttp();
    TestBed.configureTestingModule({
      providers: [HttpContributionRepository, { provide: HttpClientAdapter, useValue: http }],
    });
    repository = TestBed.inject(HttpContributionRepository);
  });

  it('reads the consolidated of a natillera', async () => {
    const consolidated = { natilleraId: 'n/1', clients: [] };
    http.get.mockReturnValue(of(consolidated));

    expect(await firstValueFrom(repository.getConsolidated('n/1'))).toBe(consolidated);
    expect(http.get).toHaveBeenCalledWith('/natilleras/n%2F1/contributions');
  });

  it('reads the statement of a client', async () => {
    http.get.mockReturnValue(of(aStatement()));

    await firstValueFrom(repository.getStatement('n1', 'c1'));

    expect(http.get).toHaveBeenCalledWith('/natilleras/n1/contributions/c1');
  });

  it('reads the statement of the signed-in user', async () => {
    http.get.mockReturnValue(of(aStatement()));

    await firstValueFrom(repository.getOwnStatement());

    expect(http.get).toHaveBeenCalledWith('/me/contributions');
  });

  it('records and clears the contribution of a month', async () => {
    http.put.mockReturnValue(of({ month: 3, amount: 50000 }));
    http.delete.mockReturnValue(of({ success: true }));

    expect(await firstValueFrom(repository.record('n1', 'c1', 3, 50000))).toBeUndefined();
    expect(await firstValueFrom(repository.clear('n1', 'c1', 3))).toBeUndefined();

    expect(http.put).toHaveBeenCalledWith('/natilleras/n1/contributions/c1/3', { amount: 50000 });
    expect(http.delete).toHaveBeenCalledWith('/natilleras/n1/contributions/c1/3');
  });
});
