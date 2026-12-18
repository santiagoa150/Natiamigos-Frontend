import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { aNatillera, textOf } from '../../../../../../testing/fakes';
import { Natillera } from '../../../domain/natillera';
import { NatilleraStartOptions } from './natillera-start-options.organism';

async function render(latestFinished: Natillera | null) {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(NatilleraStartOptions);
  fixture.componentRef.setInput('latestFinished', latestFinished);
  fixture.componentRef.setInput('suggestedYear', 2027);
  await fixture.whenStable();
  const links = [...(fixture.nativeElement as HTMLElement).querySelectorAll('a')].map((link) =>
    link.getAttribute('href'),
  );
  return { fixture, links };
}

describe('NatilleraStartOptions', () => {
  it('offers to copy the latest finished natillera or to start from scratch', async () => {
    const { fixture, links } = await render(aNatillera({ year: 2026, status: 'FINISHED' }));

    expect(textOf(fixture)).toContain('A partir de la natillera 2026');
    expect(textOf(fixture)).toContain('natillera 2027');
    expect(links).toEqual(['/natillera/nueva?desde=2026', '/natillera/nueva?desde=cero']);
  });

  it('only offers to start from scratch without finished natilleras', async () => {
    const { fixture, links } = await render(null);

    expect(textOf(fixture)).toContain('Aún no hay natilleras finalizadas');
    expect(links).toEqual(['/natillera/nueva?desde=cero']);
  });
});
