import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { NEVER, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aClient, aNatillera, button } from '../../../../../../testing/fakes';
import {
  InMemoryClientRepository,
  InMemoryNatilleraRepository,
  failWith,
} from '../../../../../../testing/repositories';
import { ClientRepository } from '../../../../client/domain/client.repository';
import { NatilleraStore } from '../../../app/natillera.store';
import { NatilleraRepository } from '../../../domain/natillera.repository';
import { NewNatilleraPage } from './new-natillera.page';

@Component({ template: 'natillera' })
class NatilleraStub {}

describe('NewNatilleraPage', () => {
  let natilleras: InMemoryNatilleraRepository;
  let clients: InMemoryClientRepository;
  let harness: RouterTestingHarness;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 5, 1));
    natilleras = new InMemoryNatilleraRepository([
      aNatillera({
        id: 'n25',
        year: 2025,
        status: 'FINISHED',
        clientIds: ['c1', 'c2'],
        clientLimit: 3,
      }),
    ]);
    clients = new InMemoryClientRepository([
      aClient({ id: 'c1', name: 'Ana Pérez' }),
      aClient({ id: 'c2', name: 'Beto Gómez', phone: null }),
      aClient({ id: 'c3', name: 'Carla Ruiz' }),
    ]);
    clients.members.set('n25', ['c1', 'c2']);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'natillera/nueva', component: NewNatilleraPage },
          { path: 'natillera', component: NatilleraStub },
        ]),
        { provide: NatilleraRepository, useValue: natilleras },
        { provide: ClientRepository, useValue: clients },
      ],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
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
  const input = (id: string) => element().querySelector<HTMLInputElement>(`#${id}`)!;
  const type = async (id: string, value: string) => {
    const field = input(id);
    field.value = value;
    field.setSelectionRange(value.length, value.length);
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new Event('blur'));
    await harness.fixture.whenStable();
  };
  const submit = () => element().querySelector<HTMLButtonElement>('button[type=submit]')!;
  const stable = () => harness.fixture.whenStable();

  it('shows a placeholder while the natilleras load', async () => {
    await open('/natillera/nueva', false);

    expect(text()).toContain('Cargando natillera…');
  });

  it('offers to try again when the natilleras could not be loaded', async () => {
    vi.spyOn(natilleras, 'getAll').mockReturnValueOnce(throwError(() => new Error('offline')));
    await open('/natillera/nueva');
    expect(text()).toContain('No pudimos cargar la natillera');

    button(harness.fixture, 'Reintentar').click();
    await stable();

    expect(text()).toContain('¿Cómo quieres empezar?');
  });

  it('asks how to start without a valid way in the address', async () => {
    await open('/natillera/nueva?desde=1990');

    expect(text()).toContain('¿Cómo quieres empezar?');
    expect(text()).toContain('A partir de la natillera 2025');
  });

  it('copies the terms and clients of a finished natillera, and creates the new one', async () => {
    await open('/natillera/nueva?desde=2025');

    expect(text()).toContain('Basada en la natillera 2025');
    expect(input('year').value).toBe('2026');
    expect(input('minimumMonthlyContribution').value).toBe('50.000');
    expect(text()).toContain('2 de 3 clientes');
    expect(submit().disabled).toBe(false);

    submit().click();
    await stable();

    expect(natilleras.natilleras.find(({ year }) => year === 2026)?.clientIds).toEqual([
      'c1',
      'c2',
    ]);
    expect(TestBed.inject(Router).url).toBe('/natillera');
  });

  it('tells how the clients changed from the natillera copied', async () => {
    await open('/natillera/nueva?desde=2025');

    const boxes = element().querySelectorAll<HTMLInputElement>('input[type=checkbox]');
    boxes[1].click();
    await stable();
    boxes[2].click();
    await stable();

    expect(text()).toContain('Clientes cambiados');
    expect(text()).toContain('Respecto a 2025: 1 nuevos y 1 quitados.');
  });

  it('warns when more clients are chosen than the limit', async () => {
    await open('/natillera/nueva?desde=2025');

    await type('clientLimit', '1');

    expect(text()).toContain('Elegiste 2 clientes, pero el límite es 1');
    expect(text()).toContain('Hay más clientes elegidos que el límite.');
    expect(submit().disabled).toBe(true);
  });

  it('waits for the clients copied before creating the natillera', async () => {
    vi.spyOn(clients, 'search').mockReturnValueOnce(NEVER);
    await open('/natillera/nueva?desde=2025');

    expect(text()).toContain('Cargando los clientes de la natillera anterior…');
    expect(submit().disabled).toBe(true);
  });

  it('lets the user load the clients copied again when they fail', async () => {
    const search = clients.search.bind(clients);
    let failures = 1;
    vi.spyOn(clients, 'search').mockImplementation((query) =>
      query.natilleraId && failures-- > 0 ? failWith(500) : search(query),
    );
    await open('/natillera/nueva?desde=2025');

    expect(text()).toContain('Carga de nuevo los clientes de la natillera anterior.');

    button(harness.fixture, 'Reintentar').click();
    await stable();

    expect(text()).toContain('2 de 3 clientes');
  });

  it('starts from scratch, asking for every term and at least one client', async () => {
    await open('/natillera/nueva?desde=cero');

    expect(text()).toContain('Desde cero');
    expect(input('year').value).toBe('2026');
    expect(text()).toContain('Completa todos los datos de la natillera con valores válidos.');

    await type('year', '2025');
    expect(text()).toContain('Ya existe la natillera de 2025.');
    await type('year', '2027');
    await type('minimumMonthlyContribution', '40000');
    await type('penaltyFreeDays', '5');
    await type('latePenaltyPerWeek', '1000');
    await type('loanInterestPercentage', '3');
    await type('managementFee', '0');
    await type('clientLimit', '5');

    expect(text()).toContain('Elige al menos un cliente.');

    element().querySelector<HTMLInputElement>('input[type=checkbox]')!.click();
    await stable();

    expect(submit().disabled).toBe(false);
    submit().click();
    await stable();

    expect(natilleras.natilleras.find(({ year }) => year === 2027)).toMatchObject({
      minimumMonthlyContribution: 40000,
      clientLimit: 5,
      clientIds: ['c1'],
    });
  });

  it('explains why the natillera could not be created', async () => {
    vi.spyOn(natilleras, 'create').mockReturnValueOnce(failWith(409));
    await open('/natillera/nueva?desde=2025');

    submit().click();
    await stable();

    expect(text()).toContain('Ya existe una natillera para ese año');
    expect(TestBed.inject(Router).url).toBe('/natillera/nueva?desde=2025');
    expect(input('year').disabled).toBe(false);
  });

  it('shows the button busy while the natillera is created, and ignores another submit', async () => {
    const create = vi.spyOn(natilleras, 'create').mockReturnValueOnce(NEVER);
    await open('/natillera/nueva?desde=2025');

    submit().click();
    await stable();

    expect(text()).toContain('Creando natillera…');
    element().querySelector('form')!.dispatchEvent(new Event('submit'));
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('does not submit an incomplete form, marking its errors', async () => {
    await open('/natillera/nueva?desde=cero');

    element().querySelector('form')!.dispatchEvent(new Event('submit'));
    await stable();

    expect(text()).toContain('Escribe un valor.');
  });
});
