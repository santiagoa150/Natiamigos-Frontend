import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { EMPTY, Observable, Subject, of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppError } from '../../../shared/domain/error/exception';
import { ClientStatement } from '../domain/client-statement';
import { Consolidated } from '../domain/consolidated';
import { ContributionRepository } from '../domain/contribution.repository';
import { ContributionSheet } from './contribution-sheet';

/** Answers each change when the test decides, and records the order they are sent in. */
class FakeContributionRepository extends ContributionRepository {
  readonly sent: string[] = [];
  readonly answers: Subject<void>[] = [];

  getConsolidated(natilleraId: string): Observable<Consolidated> {
    return of({
      natilleraId,
      clients: [
        { id: 'a', name: 'Ana', phone: null, contributions: [{ month: 1, amount: 50000 }] },
      ],
    });
  }

  getStatement(): Observable<ClientStatement> {
    return EMPTY;
  }

  getOwnStatement(): Observable<ClientStatement> {
    return EMPTY;
  }

  record(_natilleraId: string, clientId: string, month: number, amount: number): Observable<void> {
    return this.answer(`record ${clientId} ${month} ${amount}`);
  }

  clear(_natilleraId: string, clientId: string, month: number): Observable<void> {
    return this.answer(`clear ${clientId} ${month}`);
  }

  /** The request is sent when it is subscribed to, as an HTTP request. */
  private answer(request: string): Observable<void> {
    return new Observable<void>((subscriber) => {
      this.sent.push(request);
      const answer = new Subject<void>();
      this.answers.push(answer);
      return answer.subscribe(subscriber);
    });
  }

  succeed(index: number): void {
    this.answers[index].next();
    this.answers[index].complete();
  }

  fail(index: number, statusCode: number): void {
    this.answers[index].error({ statusCode } as AppError);
  }
}

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('ContributionSheet', () => {
  let sheet: ContributionSheet;
  let repository: FakeContributionRepository;
  const amountOfJanuary = () => sheet.rows()[0].amounts[0];

  beforeEach(async () => {
    repository = new FakeContributionRepository();
    TestBed.configureTestingModule({
      providers: [ContributionSheet, { provide: ContributionRepository, useValue: repository }],
    });
    sheet = TestBed.inject(ContributionSheet);
    sheet.open('n');
    await TestBed.inject(ApplicationRef).whenStable();
  });

  it('loads the ledger of the natillera', () => {
    expect(sheet.status()).toBe('ready');
    expect(sheet.rows().map((row) => [row.name, row.amounts[0]])).toEqual([['Ana', 50000]]);
  });

  it('shows a change right away and marks the cell until it is saved', async () => {
    sheet.save('a', 1, 70000);
    expect(amountOfJanuary()).toBe(70000);
    expect(sheet.cellState('a', 1)).toBe('saving');
    expect(sheet.saving()).toBe(true);

    await settle();
    repository.succeed(0);
    await settle();
    expect(repository.sent).toEqual(['record a 1 70000']);
    expect(sheet.cellState('a', 1)).toBeNull();
    expect(sheet.saving()).toBe(false);
  });

  it('goes back to the saved amount when a change cannot be saved', async () => {
    sheet.save('a', 1, 70000);
    await settle();
    repository.fail(0, 409);
    await settle();
    expect(amountOfJanuary()).toBe(50000);
    expect(sheet.cellState('a', 1)).toBe('failed');
    expect(sheet.failure()).toEqual({ name: 'Ana', month: 1, statusCode: 409 });
  });

  it('sends the changes of a cell one after the other, keeping the last one', async () => {
    sheet.save('a', 1, 60000);
    sheet.save('a', 1, null);
    await settle();
    expect(repository.sent).toEqual(['record a 1 60000']);

    repository.succeed(0);
    await settle();
    expect(repository.sent).toEqual(['record a 1 60000', 'clear a 1']);
    expect(sheet.cellState('a', 1)).toBe('saving');

    repository.fail(1, 0);
    await settle();
    // The first change was saved, so that is the amount the cell goes back to.
    expect(amountOfJanuary()).toBe(60000);
    expect(sheet.cellState('a', 1)).toBe('failed');
  });

  it('sends nothing when the amount does not change', async () => {
    sheet.save('a', 1, 50000);
    await settle();
    expect(repository.sent).toEqual([]);
  });
});
