import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { aStatement, textOf } from '../../../../../../testing/fakes';
import { ClientStatement } from '../../../domain/client-statement';
import { ClientStatementOrganism } from './client-statement.organism';

async function render(statement: ClientStatement, today: Date) {
  const fixture = TestBed.createComponent(ClientStatementOrganism);
  fixture.componentRef.setInput('statement', statement);
  fixture.componentRef.setInput('today', today);
  await fixture.whenStable();
  return fixture;
}

describe('ClientStatementOrganism', () => {
  it('shows the totals and how each month stands', async () => {
    const fixture = await render(aStatement(), new Date(2026, 3, 10));
    const text = textOf(fixture);

    expect(text).toContain('Total ahorrado');
    expect(text).toMatch(/80\.000/);
    expect(text).toContain('2 de 11');
    expect(text).toContain('1 mes sin aporte');
    expect(text).toContain('Bajo el mínimo');
    expect(text).toContain('Este mes');
    expect(text).toContain('Por venir');
  });

  it('counts several months without contribution', async () => {
    const fixture = await render(aStatement({ contributions: [] }), new Date(2026, 4, 10));

    expect(textOf(fixture)).toContain('4 meses sin aporte');
  });

  it('points out the contributions under the minimum when no month is missing', async () => {
    const fixture = await render(aStatement(), new Date(2026, 2, 1));

    expect(textOf(fixture)).not.toMatch(/meses? sin aporte/);
    expect(textOf(fixture)).toContain('1 aporte bajo el mínimo');
  });

  it('says the client is up to date', async () => {
    const fixture = await render(
      aStatement({ contributions: [{ month: 1, amount: 60000 }] }),
      new Date(2026, 1, 1),
    );

    expect(textOf(fixture)).toContain('Al día');
  });
});
