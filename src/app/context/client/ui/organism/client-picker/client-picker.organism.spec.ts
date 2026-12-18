import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aClient, button, query, textOf } from '../../../../../../testing/fakes';
import { InMemoryClientRepository, failWith } from '../../../../../../testing/repositories';
import { Client } from '../../../domain/client';
import { ClientRepository } from '../../../domain/client.repository';
import { ClientPicker } from './client-picker.organism';

@Component({
  imports: [ClientPicker],
  template: `<app-client-picker
    [(selected)]="selected"
    [limit]="limit()"
    [disabled]="disabled()"
  />`,
})
class Host {
  readonly selected = signal<readonly Client[]>([]);
  readonly limit = signal<number | null>(null);
  readonly disabled = signal(false);
}

describe('ClientPicker', () => {
  let repository: InMemoryClientRepository;

  beforeEach(() => {
    repository = new InMemoryClientRepository(
      Array.from({ length: 10 }, (_, i) =>
        aClient({
          id: `c${i}`,
          name: `Cliente ${i}`,
          phone: i === 0 ? null : `555000${i}${i}${i}${i}`,
        }),
      ),
    );
    TestBed.configureTestingModule({
      providers: [{ provide: ClientRepository, useValue: repository }],
    });
  });

  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const boxes = () => [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>(
        'input[type=checkbox]',
      ),
    ];
    const stable = () => fixture.whenStable();
    return { fixture, host: fixture.componentInstance, boxes, stable };
  }

  it('lists the clients page by page', async () => {
    const { fixture, stable } = await render();

    expect(textOf(fixture)).toContain('Cliente 0');
    expect(textOf(fixture)).toContain('Sin teléfono');
    expect(textOf(fixture)).toContain('Página 1 de 2');

    query<HTMLButtonElement>(fixture, 'button[aria-label="Página siguiente"]').click();
    await stable();

    expect(textOf(fixture)).toContain('Cliente 9');
    expect(textOf(fixture)).toContain('Página 2 de 2');

    query<HTMLButtonElement>(fixture, 'button[aria-label="Página anterior"]').click();
    await stable();

    expect(textOf(fixture)).toContain('Página 1 de 2');
  });

  it('chooses clients up to the limit, and reviews the chosen ones apart', async () => {
    const { fixture, host, boxes, stable } = await render();
    host.limit.set(2);
    await stable();

    boxes()[1].click();
    await stable();
    boxes()[0].click();
    await stable();

    expect(host.selected().map(({ name }) => name)).toEqual(['Cliente 0', 'Cliente 1']);
    expect(textOf(fixture)).toContain('2 de 2 clientes');
    expect(textOf(fixture)).toContain('Llegaste al límite');
    expect(boxes()[2].disabled).toBe(true);

    button(fixture, 'Elegidos').click();
    await stable();

    expect(boxes()).toHaveLength(2);

    boxes()[0].click();
    await stable();
    expect(host.selected().map(({ name }) => name)).toEqual(['Cliente 1']);

    button(fixture, 'Quitar todos').click();
    await stable();

    expect(host.selected()).toEqual([]);
    expect(textOf(fixture)).toContain('Aún no has elegido clientes');
  });

  it('counts the chosen clients when there is no limit', async () => {
    const { fixture, boxes, stable } = await render();

    boxes()[0].click();
    await stable();

    expect(textOf(fixture)).toContain('1 cliente elegido');
  });

  it('searches the clients when the user stops typing', async () => {
    const { fixture, stable } = await render();
    const pause = () => new Promise((resolve) => setTimeout(resolve, 350));
    const search = query<HTMLInputElement>(fixture, '#client-picker-search');

    search.value = 'Cliente 3';
    search.dispatchEvent(new Event('input'));
    await pause();
    await stable();

    expect(textOf(fixture)).toContain('Cliente 3');
    expect(textOf(fixture)).not.toContain('Cliente 4');

    search.value = 'zzz';
    search.dispatchEvent(new Event('input'));
    await pause();
    await stable();

    expect(textOf(fixture)).toContain('Ningún cliente coincide con «zzz»');

    button(fixture, 'Elegidos').click();
    fixture.componentInstance.selected.set([aClient()]);
    await stable();

    expect(textOf(fixture)).toContain('Ningún cliente elegido coincide con «zzz»');
  });

  it('invites to register the first client when there is none', async () => {
    repository.clients = [];
    const { fixture } = await render();

    expect(textOf(fixture)).toContain('Aún no hay clientes registrados');
  });

  it('registers a client and chooses it right away', async () => {
    const { fixture, host, stable } = await render();

    button(fixture, 'Registrar cliente').click();
    await stable();
    const name = query<HTMLInputElement>(fixture, '#picker-client-name');
    name.value = 'Zoe Nueva';
    name.dispatchEvent(new Event('input'));
    await stable();
    button(fixture, 'Guardar cliente').click();
    await stable();

    expect(host.selected().map(({ name }) => name)).toEqual(['Zoe Nueva']);
    expect(textOf(fixture)).not.toContain('Nuevo cliente');

    button(fixture, 'Registrar cliente').click();
    await stable();
    button(fixture, 'Cancelar').click();
    await stable();

    expect(textOf(fixture)).not.toContain('Nuevo cliente');
  });

  it('offers to try again when the clients could not be loaded', async () => {
    const search = repository.search.bind(repository);
    vi.spyOn(repository, 'search').mockReturnValueOnce(failWith(500)).mockImplementation(search);
    const { fixture, stable } = await render();
    expect(textOf(fixture)).toContain('No pudimos cargar los clientes.');

    button(fixture, 'Reintentar').click();
    await stable();

    expect(textOf(fixture)).toContain('Cliente 0');
  });

  it('blocks every change while disabled', async () => {
    const { fixture, host, boxes, stable } = await render();
    host.disabled.set(true);
    await stable();

    expect(boxes().every((box) => box.disabled)).toBe(true);
    expect(button(fixture, 'Registrar cliente').disabled).toBe(true);
  });
});
