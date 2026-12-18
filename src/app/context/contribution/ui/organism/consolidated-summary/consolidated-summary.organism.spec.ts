import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { Natillera } from '../../../../natillera/domain/natillera';
import { LedgerRow } from '../../../domain/consolidated';
import { ConsolidatedSummary } from './consolidated-summary.organism';

const natillera: Natillera = {
  id: 'n1',
  year: 2026,
  status: 'ACTIVE',
  managementFee: 0,
  minimumMonthlyContribution: 50000,
  penaltyFreeDays: 5,
  latePenaltyPerWeek: 1000,
  loanInterestPercentage: 2,
  clientLimit: 10,
  clientIds: ['a', 'b'],
};

const row = (clientId: string, amounts: (number | null)[]): LedgerRow => ({
  number: 1,
  clientId,
  name: clientId,
  phone: null,
  amounts: [...amounts, ...Array<null>(11 - amounts.length).fill(null)],
});

async function render(rows: LedgerRow[], today: Date): Promise<HTMLElement> {
  const fixture = TestBed.createComponent(ConsolidatedSummary);
  fixture.componentRef.setInput('natillera', natillera);
  fixture.componentRef.setInput('rows', rows);
  fixture.componentRef.setInput('today', today);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

const text = (element: HTMLElement): string => element.textContent?.replace(/\s+/g, ' ') ?? '';

describe('ConsolidatedSummary', () => {
  const rows = [row('a', [60000, 40000, 50000]), row('b', [30000])];

  it('adds every contribution and counts the clients', async () => {
    const element = await render(rows, new Date(2026, 1, 10));

    expect(text(element)).toContain('180.000');
    expect(text(element)).toContain('Entre 2 clientes');
  });

  it('shows the running month and how many clients already contributed to it', async () => {
    const element = await render(rows, new Date(2026, 1, 10));

    expect(text(element)).toContain('Abonos de febrero');
    expect(text(element)).toContain('40.000');
    expect(text(element)).toContain('1 de 2 ya abonaron');
  });

  it('shows the average per client once the natillera is not this year', async () => {
    const element = await render(rows, new Date(2027, 1, 10));

    expect(text(element)).toContain('Promedio por cliente');
    expect(text(element)).toContain('90.000');
  });

  it('counts the contributions under the monthly minimum', async () => {
    const element = await render(rows, new Date(2027, 1, 10));

    expect(text(element)).toContain('2 abonos por debajo del mínimo');
  });

  it('says when no contribution is under the minimum, with a single client', async () => {
    const element = await render([row('a', [50000])], new Date(2027, 1, 10));

    expect(text(element)).toContain('Ningún abono por debajo del mínimo');
    expect(text(element)).toContain('De 1 cliente');
  });

  it('has no average without clients', async () => {
    const element = await render([], new Date(2027, 1, 10));

    expect(text(element)).toContain('Entre 0 clientes');
    expect(text(element)).toMatch(/\$\s?0/);
  });
});
