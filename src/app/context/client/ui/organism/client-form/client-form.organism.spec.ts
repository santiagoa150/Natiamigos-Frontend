import { TestBed } from '@angular/core/testing';
import { NEVER } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aClient, button, query, textOf } from '../../../../../../testing/fakes';
import { InMemoryClientRepository, failWith } from '../../../../../../testing/repositories';
import { Client } from '../../../domain/client';
import { ClientRepository } from '../../../domain/client.repository';
import { ClientForm, NatilleraToJoin } from './client-form.organism';

describe('ClientForm', () => {
  let repository: InMemoryClientRepository;

  beforeEach(() => {
    repository = new InMemoryClientRepository([aClient()]);
    TestBed.configureTestingModule({
      providers: [{ provide: ClientRepository, useValue: repository }],
    });
  });

  async function render(
    inputs: { client?: Client | null; natilleraToJoin?: NatilleraToJoin | null } = {},
  ) {
    const fixture = TestBed.createComponent(ClientForm);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
    const events: string[] = [];
    const form = fixture.componentInstance;
    form.created.subscribe((client) => events.push(`created ${client.name}`));
    form.joined.subscribe((client) => events.push(`joined ${client.name}`));
    form.updated.subscribe((client) => events.push(`updated ${client.name} ${client.phone}`));
    form.cancelled.subscribe(() => events.push('cancelled'));
    const type = async (id: string, value: string) => {
      const input = query<HTMLInputElement>(fixture, `#${id}`);
      input.value = value;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('blur'));
      await fixture.whenStable();
    };
    const save = () => button(fixture, 'Guardar');
    return { fixture, events, type, save };
  }

  it('registers a client with its name cleaned, and empties the form', async () => {
    const { fixture, events, type, save } = await render();
    expect(save().disabled).toBe(true);

    await type('client-name', '  María   Gómez ');
    await type('client-phone', '');
    save().click();
    await fixture.whenStable();

    expect(repository.clients.at(-1)).toMatchObject({ name: 'María Gómez', phone: null });
    expect(events).toEqual(['created María Gómez']);
    expect(query<HTMLInputElement>(fixture, '#client-name').value).toBe('');
  });

  it('explains what is wrong with the name and the phone', async () => {
    const { fixture, type, save } = await render();

    await type('client-name', 'A');
    await type('client-phone', '12');

    expect(textOf(fixture)).toContain('Escribe un nombre de entre 2 y 100 caracteres.');
    expect(textOf(fixture)).toContain('Escribe un teléfono de 7 a 15 dígitos');
    expect(save().disabled).toBe(true);
  });

  it('saves with Enter, and marks the errors when the form is not valid', async () => {
    const { fixture, events, type } = await render();
    const name = query<HTMLInputElement>(fixture, '#client-name');

    name.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await fixture.whenStable();
    expect(textOf(fixture)).toContain('Escribe un nombre');

    await type('client-name', 'Carlos');
    await type('client-phone', '300 123 4567');
    name.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await fixture.whenStable();

    expect(events).toEqual(['created Carlos']);
    expect(repository.clients.at(-1)?.phone).toBe('300 123 4567');
  });

  it('joins the active natillera by default when it has room, unless unchecked', async () => {
    const create = vi.spyOn(repository, 'create');
    const { fixture, events, type, save } = await render({
      natilleraToJoin: { year: 2026, full: false },
    });
    const join = query<HTMLInputElement>(fixture, 'input[type=checkbox]');
    expect(textOf(fixture)).toContain('Agregarlo a la natillera 2026');
    expect(join.checked).toBe(true);

    await type('client-name', 'Carlos');
    save().click();
    await fixture.whenStable();

    expect(create).toHaveBeenLastCalledWith({ name: 'Carlos', phone: null }, true);
    expect(events).toEqual(['joined Carlos', 'created Carlos']);

    join.click();
    await fixture.whenStable();
    await type('client-name', 'Diana');
    save().click();
    await fixture.whenStable();

    expect(create).toHaveBeenLastCalledWith({ name: 'Diana', phone: null }, false);
  });

  it('cannot join a natillera that is full', async () => {
    const create = vi.spyOn(repository, 'create');
    const { fixture, type, save } = await render({ natilleraToJoin: { year: 2026, full: true } });

    expect(textOf(fixture)).toContain('ya tiene el máximo de clientes');
    expect(query<HTMLInputElement>(fixture, 'input[type=checkbox]').disabled).toBe(true);
    await type('client-name', 'Carlos');
    save().click();
    await fixture.whenStable();

    expect(create).toHaveBeenCalledWith({ name: 'Carlos', phone: null }, false);
  });

  it('edits a client, once something changed', async () => {
    const { fixture, events, type, save } = await render({
      client: aClient(),
      natilleraToJoin: { year: 2026, full: false },
    });
    expect(query<HTMLInputElement>(fixture, '#client-phone').value).toBe('300 123 4567');
    expect(textOf(fixture)).toContain('Guardar cambios');
    expect(textOf(fixture)).not.toContain('Agregarlo');
    expect(save().disabled).toBe(true);

    await type('client-phone', '');
    save().click();
    await fixture.whenStable();

    expect(events).toEqual(['updated Ana Pérez null']);
  });

  it('tells it is saving and cancels', async () => {
    vi.spyOn(repository, 'create').mockReturnValue(NEVER);
    const { fixture, events, type, save } = await render();

    await type('client-name', 'Carlos');
    save().click();
    await fixture.whenStable();

    expect(textOf(fixture)).toContain('Guardando…');
    button(fixture, 'Cancelar').click();
    expect(events).toEqual(['cancelled']);
  });

  it.each([
    [409, { year: 2026, full: false }, 'La natillera 2026 ya no tiene cupo'],
    [409, null, 'Algo salió mal de nuestro lado'],
    [400, null, 'Revisa el nombre y el teléfono'],
    [403, null, 'Tu rol no tiene permiso'],
    [404, null, 'Este cliente ya no existe'],
    [0, null, 'No pudimos conectarnos'],
    [408, null, 'No pudimos conectarnos'],
  ])('explains an answer %s from the API', async (status, natilleraToJoin, message) => {
    vi.spyOn(repository, 'create').mockReturnValue(failWith(status));
    const { fixture, type, save } = await render({ natilleraToJoin });

    await type('client-name', 'Carlos');
    save().click();
    await fixture.whenStable();

    expect(textOf(fixture)).toContain(message);
  });
});
