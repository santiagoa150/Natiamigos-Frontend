import { TestBed } from '@angular/core/testing';
import { Observable, Subject, of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { Natillera, NatilleraDraft } from '../domain/natillera';
import { NatilleraRepository } from '../domain/natillera.repository';
import { NatilleraStore } from './natillera.store';

const natillera = (year: number, status: Natillera['status'], clientIds: string[]): Natillera => ({
  id: `natillera-${year}`,
  year,
  status,
  managementFee: 0,
  minimumMonthlyContribution: 0,
  penaltyFreeDays: 0,
  latePenaltyPerWeek: 0,
  loanInterestPercentage: 0,
  clientLimit: 10,
  clientIds,
});

/** Answers each change when the test decides, to check answers arriving out of order. */
class FakeNatilleraRepository extends NatilleraRepository {
  readonly answers = new Map<string, Subject<Natillera>>();

  getAll(): Observable<Natillera[]> {
    return of([natillera(2025, 'FINISHED', ['a']), natillera(2026, 'ACTIVE', ['a', 'b'])]);
  }

  create(draft: NatilleraDraft): Observable<Natillera> {
    return of({ ...draft, id: 'new', status: 'ACTIVE' });
  }

  addClientToActive(clientId: string): Observable<Natillera> {
    return this.answer(clientId);
  }

  removeClientFromActive(clientId: string): Observable<Natillera> {
    return this.answer(clientId);
  }

  private answer(clientId: string): Observable<Natillera> {
    const answer = new Subject<Natillera>();
    this.answers.set(clientId, answer);
    return answer;
  }

  /** The server's natillera, as it was when that change was saved. */
  reply(clientId: string, clientIds: string[]): void {
    const answer = this.answers.get(clientId)!;
    answer.next(natillera(2026, 'ACTIVE', clientIds));
    answer.complete();
  }
}

describe('NatilleraStore', () => {
  let store: NatilleraStore;
  let repository: FakeNatilleraRepository;

  beforeEach(async () => {
    repository = new FakeNatilleraRepository();
    TestBed.configureTestingModule({
      providers: [{ provide: NatilleraRepository, useValue: repository }],
    });
    store = TestBed.inject(NatilleraStore);
    await store.load();
  });

  it('changes only the clients of the current natillera, once each change is saved', () => {
    store.addClient('c').subscribe();
    store.removeClient('a').subscribe();
    expect(store.current()?.clientIds).toEqual(['a', 'b']);

    // The removal is answered first; the addition's answer, older, does not bring "a" back.
    repository.reply('a', ['b', 'c']);
    repository.reply('c', ['a', 'b', 'c']);

    expect(store.current()?.clientIds).toEqual(['b', 'c']);
    expect(store.latestFinished()?.clientIds).toEqual(['a']);
  });

  it('marks a client that joined while it was registered, only once', () => {
    store.clientJoined('c');
    store.clientJoined('c');
    expect(store.current()?.clientIds).toEqual(['a', 'b', 'c']);
  });
});
