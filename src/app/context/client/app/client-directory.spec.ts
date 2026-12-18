import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { aClient } from '../../../../testing/fakes';
import { InMemoryClientRepository } from '../../../../testing/repositories';
import { ClientRepository } from '../domain/client.repository';
import { ClientDirectory } from './client-directory';

describe('ClientDirectory', () => {
  it('reads every page of the clients of a natillera, ordered by name', async () => {
    const clients = Array.from({ length: 205 }, (_, i) =>
      aClient({ id: `c${i}`, name: `Cliente ${String(i).padStart(3, '0')}` }),
    );
    const repository = new InMemoryClientRepository([
      ...clients,
      aClient({ id: 'other', name: 'Otro' }),
    ]);
    repository.members.set(
      'n1',
      clients.map(({ id }) => id),
    );
    const search = vi.spyOn(repository, 'search');
    TestBed.configureTestingModule({
      providers: [{ provide: ClientRepository, useValue: repository }],
    });

    const found = await firstValueFrom(TestBed.inject(ClientDirectory).allOfNatillera('n1'));

    expect(found).toHaveLength(205);
    expect(found[0].name).toBe('Cliente 000');
    expect(search.mock.calls.map(([query]) => query.page)).toEqual([1, 2, 3]);
  });
});
