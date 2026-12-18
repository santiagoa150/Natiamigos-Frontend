import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { aNatillera, button, textOf } from '../../../../../../testing/fakes';
import { InMemoryNatilleraRepository } from '../../../../../../testing/repositories';
import { SystemModuleStore } from '../../../../system-module/app/system-module.store';
import { NatilleraStore } from '../../../app/natillera.store';
import { Natillera } from '../../../domain/natillera';
import { NatilleraRepository } from '../../../domain/natillera.repository';
import { NatilleraPage } from './natillera.page';

async function render(
  natilleras: Natillera[],
  options: { canSeeClients?: boolean; load?: boolean } = {},
) {
  const repository = new InMemoryNatilleraRepository(natilleras);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: NatilleraRepository, useValue: repository },
      { provide: SystemModuleStore, useValue: { isEnabled: () => options.canSeeClients ?? false } },
    ],
  });
  const store = TestBed.inject(NatilleraStore);
  if (options.load ?? true) {
    await store.load();
  }
  const fixture = TestBed.createComponent(NatilleraPage);
  await fixture.whenStable();
  return { fixture, store, repository };
}

describe('NatilleraPage', () => {
  it('shows a placeholder while the natillera loads', async () => {
    const { fixture } = await render([], { load: false });

    expect(textOf(fixture)).toContain('Cargando natillera…');
  });

  it('shows the active natillera and its terms', async () => {
    const { fixture } = await render([aNatillera({ year: 2026 })], { canSeeClients: true });

    expect(textOf(fixture)).toContain('Natillera 2026');
    expect(textOf(fixture)).toContain('Activa');
    expect(textOf(fixture)).toContain('Ver clientes');
  });

  it('shows a finished natillera the user chose', async () => {
    const { fixture, store } = await render([
      aNatillera({ year: 2026 }),
      aNatillera({ id: 'n25', year: 2025, status: 'FINISHED' }),
    ]);

    store.select(2025);
    await fixture.whenStable();

    expect(textOf(fixture)).toContain('Natillera 2025');
    expect(textOf(fixture)).toContain('Esta natillera ya terminó');
    expect(textOf(fixture)).not.toContain('Ver clientes');
  });

  it('offers to start a natillera when none is active, pointing to the past ones', async () => {
    const { fixture } = await render([aNatillera({ year: 2025, status: 'FINISHED' })]);

    expect(textOf(fixture)).toContain('No hay una natillera activa');
    expect(textOf(fixture)).toContain('A partir de la natillera 2025');
    expect(textOf(fixture)).toContain('natilleras anteriores');
  });

  it('does not point to past natilleras when there are none', async () => {
    const { fixture } = await render([]);

    expect(textOf(fixture)).toContain('No hay una natillera activa');
    expect(textOf(fixture)).not.toContain('natilleras anteriores');
  });

  it('offers to try again when the natillera could not be loaded', async () => {
    const repository = new InMemoryNatilleraRepository([aNatillera()]);
    vi.spyOn(repository, 'getAll').mockReturnValueOnce(throwError(() => new Error('offline')));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: NatilleraRepository, useValue: repository },
        { provide: SystemModuleStore, useValue: { isEnabled: () => false } },
      ],
    });
    await TestBed.inject(NatilleraStore).load();
    const fixture = TestBed.createComponent(NatilleraPage);
    await fixture.whenStable();
    expect(textOf(fixture)).toContain('No pudimos cargar la natillera');

    button(fixture, 'Reintentar').click();
    await fixture.whenStable();

    expect(textOf(fixture)).toContain('Natillera 2026');
  });
});
