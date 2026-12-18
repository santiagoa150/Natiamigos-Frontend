import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aClient, aNatillera, button, textOf } from '../../../../../../testing/fakes';
import {
  InMemoryClientRepository,
  InMemoryNatilleraRepository,
  failWith,
} from '../../../../../../testing/repositories';
import { ErrorReporter } from '../../../../../shared/domain/error/error-reporter';
import { NatilleraStore } from '../../../../natillera/app/natillera.store';
import { NatilleraRepository } from '../../../../natillera/domain/natillera.repository';
import { SystemModuleStore } from '../../../../system-module/app/system-module.store';
import { ClientListExporter, ClientListPrinter } from '../../../domain/client-list-exporter';
import { ClientRepository } from '../../../domain/client.repository';
import { ALL_CLIENTS, ClientFilters } from '../../organism/client-filters/client-filters.organism';
import { ClientForm } from '../../organism/client-form/client-form.organism';
import { ClientListActions } from '../../organism/client-list-actions/client-list-actions.organism';
import { ClientMemberRow } from '../../organism/client-member-row/client-member-row.organism';
import { ClientMembershipPanel } from '../../organism/client-membership-panel/client-membership-panel.organism';
import { ClientPager } from '../../organism/client-pager/client-pager.organism';
import { ClientRow } from '../../organism/client-row/client-row.organism';
import { ClientsPage } from './clients.page';

describe('ClientsPage', () => {
  let clients: InMemoryClientRepository;
  let natilleras: InMemoryNatilleraRepository;
  let modules: Set<string>;
  const exporter = { export: vi.fn(() => Promise.resolve()) };
  const printer = { print: vi.fn(() => Promise.resolve()) };
  const reporter = { error: vi.fn(), warn: vi.fn() };
  let fixture: ComponentFixture<ClientsPage>;

  beforeEach(() => {
    vi.clearAllMocks();
    modules = new Set(['NATILLERA', 'CLIENTS', 'CONSOLIDATED']);
    clients = new InMemoryClientRepository([
      aClient({ id: 'c1', name: 'Ana Pérez' }),
      aClient({ id: 'c2', name: 'Beto Gómez' }),
      aClient({ id: 'c3', name: 'Carla Ruiz' }),
    ]);
    clients.members.set('n26', ['c1', 'c2']);
    natilleras = new InMemoryNatilleraRepository([
      aNatillera({ id: 'n26', year: 2026, clientIds: ['c1', 'c2'], clientLimit: 3 }),
      aNatillera({ id: 'n24', year: 2024, status: 'FINISHED', clientIds: [] }),
    ]);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ClientRepository, useValue: clients },
        { provide: NatilleraRepository, useValue: natilleras },
        {
          provide: SystemModuleStore,
          useValue: { isEnabled: (name: string) => modules.has(name) },
        },
        { provide: ClientListExporter, useValue: exporter },
        { provide: ClientListPrinter, useValue: printer },
        { provide: ErrorReporter, useValue: reporter },
      ],
    });
  });

  async function render(loadNatilleras = true) {
    if (loadNatilleras) {
      await TestBed.inject(NatilleraStore).load();
    }
    fixture = TestBed.createComponent(ClientsPage);
    await fixture.whenStable();
  }

  const stable = () => fixture.whenStable();
  const text = () => textOf(fixture);
  const child = <T>(type: Type<T>, index = 0): T =>
    fixture.debugElement.queryAll(By.directive(type))[index].componentInstance as T;
  const count = (type: Type<unknown>) => fixture.debugElement.queryAll(By.directive(type)).length;
  const pause = () => new Promise((resolve) => setTimeout(resolve, 350));

  it('lists the clients of the natillera chosen in the top bar', async () => {
    await render();

    expect(text()).toContain('Ana Pérez');
    expect(text()).toContain('Beto Gómez');
    expect(text()).not.toContain('Carla Ruiz');
    expect(count(ClientListActions)).toBe(1);
  });

  it('lists every client for roles that cannot see the natilleras', async () => {
    modules.delete('NATILLERA');
    await render(false);

    expect(text()).toContain('Carla Ruiz');
    expect(count(ClientListActions)).toBe(0);
  });

  it('lists every client, marking those of the active natillera', async () => {
    await render();

    child(ClientFilters).filter.set(ALL_CLIENTS);
    await stable();

    expect(text()).toContain('Carla Ruiz');
    expect(child(ClientRow, 0).memberOf()).toBe(2026);
    expect(child(ClientRow, 2).memberOf()).toBeNull();
  });

  it('searches the clients when the user stops typing', async () => {
    await render();

    child(ClientFilters).search.set('zzz');
    await pause();
    await stable();

    expect(text()).toContain('Ningún cliente coincide con «zzz»');
  });

  it('says when the natillera has no clients', async () => {
    await render();

    TestBed.inject(NatilleraStore).select(2024);
    await stable();

    expect(text()).toContain('La natillera 2024 no tiene clientes');
  });

  it('invites to register the first client when there is none', async () => {
    modules.delete('NATILLERA');
    clients.clients = [];
    await render(false);

    expect(text()).toContain('Aún no hay clientes');

    button(fixture, 'Registrar el primero').click();
    await stable();

    expect(count(ClientForm)).toBe(1);
    expect(text()).not.toContain('Registrar el primero');

    child(ClientForm).cancelled.emit();
    await stable();

    expect(count(ClientForm)).toBe(0);
  });

  it('confirms a client registered, listing every client to show it', async () => {
    await render();
    button(fixture, 'Nuevo cliente').click();
    await stable();

    const created = aClient({ id: 'c9', name: 'Diana Nueva' });
    clients.clients.push(created);
    child(ClientForm).created.emit(created);
    await stable();

    expect(text()).toContain('Registramos a Diana Nueva. Ya puede participar');
    expect(text()).toContain('Carla Ruiz');
  });

  it('confirms a client that joined the active natillera, listing its clients', async () => {
    await render();
    TestBed.inject(NatilleraStore).select(2024);
    await stable();
    button(fixture, 'Nuevo cliente').click();
    await stable();

    const created = aClient({ id: 'c9', name: 'Diana Nueva' });
    clients.clients.push(created);
    clients.members.set('n26', ['c1', 'c2', 'c9']);
    child(ClientForm).joined.emit(created);
    child(ClientForm).created.emit(created);
    await stable();

    expect(text()).toContain('Registramos a Diana Nueva y lo agregamos a la natillera 2026');
    expect(TestBed.inject(NatilleraStore).selected()?.year).toBe(2026);
    expect(text()).toContain('Diana Nueva');

    fixture.debugElement.query(By.css('[aria-label="Cerrar aviso"]')).nativeElement.click();
    await stable();

    expect(text()).not.toContain('Registramos');
  });

  it('edits a client in its row', async () => {
    await render();

    child(ClientRow).edit.emit();
    await stable();

    expect(text()).toContain('Editar a Ana Pérez');

    child(ClientForm).updated.emit(aClient({ name: 'Ana María' }));
    await stable();

    expect(text()).toContain('Guardamos los cambios de Ana María.');

    child(ClientRow).edit.emit();
    await stable();
    child(ClientForm).cancelled.emit();
    await stable();

    expect(text()).not.toContain('Editar a');
  });

  it('chooses the clients of the active natillera one by one', async () => {
    await render();

    child(ClientListActions).manage.emit();
    await stable();

    expect(count(ClientMemberRow)).toBe(3);
    expect(child(ClientMemberRow, 0).member()).toBe(true);
    expect(child(ClientMemberRow, 2).member()).toBe(false);

    child(ClientMemberRow, 2).toggled.emit(true);
    await stable();

    expect(TestBed.inject(NatilleraStore).current()?.clientIds).toEqual(['c1', 'c2', 'c3']);
    // The natillera is full now: no one else can join, and it keeps at least one client.
    expect(child(ClientMemberRow, 2).member()).toBe(true);

    child(ClientMemberRow, 0).toggled.emit(false);
    await stable();

    expect(TestBed.inject(NatilleraStore).current()?.clientIds).toEqual(['c2', 'c3']);

    child(ClientMembershipPanel).done.emit();
    await stable();

    expect(count(ClientMemberRow)).toBe(0);
  });

  it('tells when a client could not be added to the natillera', async () => {
    vi.spyOn(natilleras, 'addClientToActive').mockReturnValue(
      failWith(409, { code: 'NATILLERA_FULL' }),
    );
    await render();
    child(ClientListActions).manage.emit();
    await stable();

    child(ClientMemberRow, 2).toggled.emit(true);
    await stable();

    expect(child(ClientMembershipPanel).failure()).toEqual({
      name: 'Carla Ruiz',
      adding: true,
      statusCode: 409,
      code: 'NATILLERA_FULL',
    });

    child(ClientMembershipPanel).dismissed.emit();
    await stable();

    expect(child(ClientMembershipPanel).failure()).toBeNull();
  });

  it('downloads and prints every client of the natillera', async () => {
    await render();

    child(ClientListActions).download.emit();
    await vi.waitFor(() => expect(exporter.export).toHaveBeenCalled());
    child(ClientListActions).print.emit();
    await vi.waitFor(() => expect(printer.print).toHaveBeenCalled());

    expect(exporter.export).toHaveBeenCalledWith(
      expect.objectContaining({ natilleraYear: 2026, natilleraActive: true, clientLimit: 3 }),
    );
    const [list] = printer.print.mock.calls[0] as unknown as [{ clients: { name: string }[] }];
    expect(list.clients.map(({ name }) => name)).toEqual(['Ana Pérez', 'Beto Gómez']);
  });

  it('tells when the list could not be downloaded', async () => {
    exporter.export.mockRejectedValueOnce(new Error('disk full'));
    await render();

    child(ClientListActions).download.emit();
    await vi.waitFor(() => expect(reporter.error).toHaveBeenCalled());
    await stable();

    expect(child(ClientListActions).failed()).toBe('download');
    expect(child(ClientListActions).busy()).toBeNull();
  });

  it('offers to try again when the clients could not be loaded', async () => {
    const search = clients.search.bind(clients);
    vi.spyOn(clients, 'search').mockReturnValueOnce(failWith(500)).mockImplementation(search);
    await render();

    expect(text()).toContain('No pudimos cargar los clientes');

    button(fixture, 'Reintentar').click();
    await stable();

    expect(text()).toContain('Ana Pérez');
  });

  it('goes through the pages of clients', async () => {
    modules.delete('NATILLERA');
    clients.clients = Array.from({ length: 25 }, (_, i) =>
      aClient({ id: `p${i}`, name: `Persona ${String(i).padStart(2, '0')}` }),
    );
    await render(false);

    child(ClientPager).next.emit();
    await stable();

    expect(text()).toContain('Persona 24');

    child(ClientPager).previous.emit();
    await stable();

    expect(text()).toContain('Persona 00');
  });

  it('waits for the natilleras before listing the clients', async () => {
    await render(false);

    expect(text()).toContain('Cargando clientes…');
  });
});
