import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { aNatillera, textOf } from '../../../../../../testing/fakes';
import { NatilleraTerms } from './natillera-terms.organism';

async function render(changes: Parameters<typeof aNatillera>[0], showClientsLink = false) {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(NatilleraTerms);
  fixture.componentRef.setInput('natillera', aNatillera(changes));
  fixture.componentRef.setInput('showClientsLink', showClientsLink);
  await fixture.whenStable();
  return fixture;
}

describe('NatilleraTerms', () => {
  it('shows the terms of the natillera', async () => {
    const fixture = await render({
      penaltyFreeDays: 5,
      loanInterestPercentage: 2.5,
      clientLimit: 10,
    });
    const text = textOf(fixture);

    expect(text).toContain('5 días');
    expect(text).toContain('2,5 %');
    expect(text).toContain('2 de 10 posibles');
    expect(text).not.toContain('Ver clientes');
  });

  it('says one day in singular, and links to the clients for roles that can see them', async () => {
    const fixture = await render({ penaltyFreeDays: 1 }, true);

    expect(textOf(fixture)).toContain('1 día');
    expect(textOf(fixture)).toContain('Ver clientes');
  });
});
