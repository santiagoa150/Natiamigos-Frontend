import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { Natillera } from '../../../../natillera/domain/natillera';
import { ALL_CLIENTS, ClientFilters } from './client-filters.organism';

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

async function render(selected: Natillera | null, filter = ALL_CLIENTS) {
  const fixture = TestBed.createComponent(ClientFilters);
  fixture.componentRef.setInput('natillera', selected);
  fixture.componentRef.setInput('filter', filter);
  await fixture.whenStable();
  return { fixture, element: fixture.nativeElement as HTMLElement };
}

const buttons = (element: HTMLElement) => [...element.querySelectorAll('button')];

describe('ClientFilters', () => {
  it('offers the natillera and every client, marking the one chosen', async () => {
    const { element } = await render(natillera, 'n1');

    expect(buttons(element).map((button) => button.textContent?.trim())).toEqual([
      'Natillera 2026',
      'Todos',
    ]);
    expect(buttons(element).map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'true',
      'false',
    ]);
  });

  it('chooses the filter clicked', async () => {
    const { fixture, element } = await render(natillera, 'n1');

    buttons(element)[1].click();
    await fixture.whenStable();

    expect(fixture.componentInstance.filter()).toBe(ALL_CLIENTS);
    expect(buttons(element)[1].getAttribute('aria-pressed')).toBe('true');
  });

  it('offers only the search without a natillera', async () => {
    const { element } = await render(null);

    expect(buttons(element)).toHaveLength(0);
    expect(element.querySelector('input[type=search]')).not.toBeNull();
  });

  it('updates the search as the user types', async () => {
    const { fixture, element } = await render(null);
    const input = element.querySelector<HTMLInputElement>('input[type=search]')!;

    input.value = '300';
    input.dispatchEvent(new Event('input'));

    expect(fixture.componentInstance.search()).toBe('300');
  });
});
