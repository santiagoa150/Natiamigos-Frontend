import { ComponentFixture } from '@angular/core/testing';
import { Observable, of } from 'rxjs';
import { Mock, vi } from 'vitest';
import { Client } from '../app/context/client/domain/client';
import { ClientStatement } from '../app/context/contribution/domain/client-statement';
import { Natillera } from '../app/context/natillera/domain/natillera';
import { HttpClientAdapter } from '../app/shared/infra/adapter/http/http-client.adapter';

/**
 * Helpers shared by the unit tests (`*.spec.ts`). They live outside `src/app`, so they are not part of the app nor of
 * its coverage.
 */

/** An HttpClientAdapter whose methods are mocks answering `undefined`, to check what a repository sends. */
export type FakeHttp = Record<
  'get' | 'post' | 'put' | 'patch' | 'delete',
  Mock<(...args: unknown[]) => Observable<unknown>>
>;

export function fakeHttp(): FakeHttp & HttpClientAdapter {
  const answer = () => vi.fn((): Observable<unknown> => of(undefined));
  return {
    get: answer(),
    post: answer(),
    put: answer(),
    patch: answer(),
    delete: answer(),
  } as unknown as FakeHttp & HttpClientAdapter;
}

/** A natillera, active by default, with the given changes. */
export function aNatillera(changes: Partial<Natillera> = {}): Natillera {
  return {
    id: 'n1',
    year: 2026,
    status: 'ACTIVE',
    managementFee: 10000,
    minimumMonthlyContribution: 50000,
    penaltyFreeDays: 5,
    latePenaltyPerWeek: 2000,
    loanInterestPercentage: 2.5,
    clientLimit: 10,
    clientIds: ['c1', 'c2'],
    ...changes,
  };
}

/** A client with the given changes. */
export function aClient(changes: Partial<Client> = {}): Client {
  return { id: 'c1', name: 'Ana Pérez', phone: '3001234567', ...changes };
}

/** What client c1 contributed to natillera n1 (2026, minimum 50.000), with the given changes. */
export function aStatement(changes: Partial<ClientStatement> = {}): ClientStatement {
  return {
    natillera: { id: 'n1', year: 2026, status: 'ACTIVE', minimumMonthlyContribution: 50000 },
    client: { id: 'c1', name: 'Ana Pérez', phone: '3001234567' },
    contributions: [
      { month: 1, amount: 50000 },
      { month: 2, amount: 30000 },
    ],
    ...changes,
  };
}

/** The text of a rendered component, with its whitespace collapsed. */
export function textOf(fixture: ComponentFixture<unknown>): string {
  return (fixture.nativeElement as HTMLElement).textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

/** The first element matching a selector in a rendered component; fails the test if there is none. */
export function query<E extends Element = HTMLElement>(
  fixture: ComponentFixture<unknown>,
  selector: string,
): E {
  const element = (fixture.nativeElement as HTMLElement).querySelector<E>(selector);
  if (!element) {
    throw new Error(`No element matches ${selector}`);
  }
  return element;
}

/** The first button whose text contains the given text; fails the test if there is none. */
export function button(fixture: ComponentFixture<unknown>, text: string): HTMLButtonElement {
  const found = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].find(
    (each) => each.textContent?.includes(text),
  );
  if (!found) {
    throw new Error(`No button says ${text}`);
  }
  return found;
}

/** A JWT whose payload is the given object (the signature is not checked by the app). */
export function aJwt(payload: object): string {
  const encode = (value: object) =>
    btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.signature`;
}
