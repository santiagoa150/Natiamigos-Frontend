import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Observable, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aClient, aNatillera, aStatement } from '../../../../../../testing/fakes';
import {
  InMemoryClientRepository,
  InMemoryNatilleraRepository,
  failWith,
} from '../../../../../../testing/repositories';
import { ClientStatement } from '../../../../contribution/domain/client-statement';
import { ContributionRepository } from '../../../../contribution/domain/contribution.repository';
import { NatilleraStore } from '../../../../natillera/app/natillera.store';
import { NatilleraRepository } from '../../../../natillera/domain/natillera.repository';
import { SystemModuleStore } from '../../../../system-module/app/system-module.store';
import { ClientRepository } from '../../../domain/client.repository';
import { ClientDetailPage } from './client-detail.page';

describe('ClientDetailPage', () => {
  let clients: InMemoryClientRepository;
  let natilleras: InMemoryNatilleraRepository;
  let canSeeConsolidated: boolean;
  const contributions = {
    getStatement: vi.fn<(n: string, c: string) => Observable<ClientStatement>>(),
  };
  let harness: RouterTestingHarness;

  beforeEach(() => {
    vi.clearAllMocks();
    canSeeConsolidated = true;
    contributions.getStatement.mockImplementation((natilleraId) =>
      of(aStatement({ natillera: { ...aStatement().natillera, id: natilleraId } })),
    );
    clients = new InMemoryClientRepository([
      aClient(),
      aClient({ id: 'c2', name: 'Beto Gómez', phone: null }),
    ]);
    natilleras = new InMemoryNatilleraRepository([
      aNatillera({ id: 'n26', year: 2026, clientIds: ['c1'] }),
      aNatillera({ id: 'n25', year: 2025, status: 'FINISHED', clientIds: ['c1', 'c2'] }),
    ]);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'clientes/:clientId', component: ClientDetailPage }]),
        { provide: ClientRepository, useValue: clients },
        { provide: NatilleraRepository, useValue: natilleras },
        { provide: ContributionRepository, useValue: contributions },
        { provide: SystemModuleStore, useValue: { isEnabled: () => canSeeConsolidated } },
      ],
    });
  });

  async function open(url: string, load = true) {
    if (load) {
      await TestBed.inject(NatilleraStore).load();
    }
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    await harness.fixture.whenStable();
  }

  const element = () => harness.routeNativeElement as HTMLElement;
  const text = () => element().textContent?.replace(/\s+/g, ' ') ?? '';
  const stable = () => harness.fixture.whenStable();
  const buttonWith = (label: string) =>
    [...element().querySelectorAll('button')].find((each) => each.textContent?.includes(label))!;
  const backLink = () => element().querySelector('a')!.getAttribute('href');

  it('shows the client and what it contributed to the natillera chosen', async () => {
    await open('/clientes/c1');

    expect(text()).toContain('Ana Pérez');
    expect(element().querySelector('a[href^="tel:"]')).not.toBeNull();
    expect(text()).toContain('Aportes a la natillera 2026');
    expect(text()).toContain('Ver en el consolidado');
    expect(text()).toContain('Total ahorrado');
    expect(contributions.getStatement).toHaveBeenCalledWith('n26', 'c1');
    expect(backLink()).toBe('/clientes');
  });

  it('goes back to the consolidated when opened from it, without linking to it again for other roles', async () => {
    canSeeConsolidated = false;
    await open('/clientes/c1?desde=consolidado');

    expect(backLink()).toBe('/consolidado');
    expect(text()).toContain('Volver al consolidado');
    expect(text()).not.toContain('Ver en el consolidado');
  });

  it('switches between the natilleras the client took part in', async () => {
    await open('/clientes/c1');

    buttonWith('2025').click();
    await stable();

    expect(text()).toContain('Aportes a la natillera 2025');
    expect(text()).toContain('La natillera ya finalizó');
    expect(contributions.getStatement).toHaveBeenLastCalledWith('n25', 'c1');

    buttonWith('2026').click();
    await stable();

    expect(text()).toContain('Aportes a la natillera 2026');
  });

  it('says when the client does not take part in the natillera chosen', async () => {
    await open('/clientes/c2');

    expect(text()).toContain('Sin teléfono');
    expect(text()).toContain('Beto Gómez no participa en la natillera 2026');
    expect(text()).toContain('Elige arriba una de las natilleras');
  });

  it('says when there is no natillera and the client never took part in one', async () => {
    natilleras.natilleras = [];
    await open('/clientes/c2');

    expect(text()).toContain('No hay una natillera en curso');
    expect(text()).toContain('Todavía no ha participado en ninguna natillera');
  });

  it('says when the client does not exist', async () => {
    await open('/clientes/nobody');

    expect(text()).toContain('Este cliente no existe');
  });

  it('offers to try again when the client could not be loaded', async () => {
    const getById = clients.getById.bind(clients);
    vi.spyOn(clients, 'getById').mockReturnValueOnce(failWith(500)).mockImplementation(getById);
    await open('/clientes/c1');
    expect(text()).toContain('No pudimos cargar el cliente');

    buttonWith('Reintentar').click();
    await stable();

    expect(text()).toContain('Ana Pérez');
  });

  it('offers to try again when the statement could not be loaded', async () => {
    contributions.getStatement.mockReturnValueOnce(failWith(500));
    await open('/clientes/c1');
    expect(text()).toContain('No pudimos cargar los aportes de Ana Pérez');

    buttonWith('Reintentar').click();
    await stable();

    expect(text()).toContain('Total ahorrado');
  });

  it('offers to try again when the natilleras could not be loaded', async () => {
    vi.spyOn(natilleras, 'getAll').mockReturnValueOnce(throwError(() => new Error('offline')));
    await open('/clientes/c1');
    expect(text()).toContain('No pudimos cargar las natilleras');

    buttonWith('Reintentar').click();
    await stable();

    expect(text()).toContain('Aportes a la natillera 2026');
  });

  it('shows placeholders while loading', async () => {
    await open('/clientes/c1', false);

    expect(text()).toContain('Ana Pérez');
    expect(element().querySelector('[aria-busy=true]')).not.toBeNull();
  });
});
