import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { Client } from '../../../domain/client';
import { ClientRow } from './client-row.organism';

async function render(client: Client, memberOf: number | null = null) {
  const fixture = TestBed.createComponent(ClientRow);
  fixture.componentRef.setInput('client', client);
  fixture.componentRef.setInput('memberOf', memberOf);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  return { fixture, element, text: () => element.textContent?.replace(/\s+/g, ' ') ?? '' };
}

describe('ClientRow', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('shows the client and links to its detail', async () => {
    const { element, text } = await render({ id: 'c1', name: 'Ana Pérez', phone: '3001234567' });

    expect(text()).toContain('AP');
    expect(text()).toContain('Ana Pérez');
    expect(text()).toContain('300 123 4567');
    const link = element.querySelector('a')!;
    expect(link.getAttribute('href')).toBe('/clientes/c1');
    expect(link.getAttribute('aria-label')).toBe('Ver el detalle de Ana Pérez');
  });

  it('says when the client has no phone', async () => {
    const { text } = await render({ id: 'c1', name: 'Ana', phone: null });

    expect(text()).toContain('Sin teléfono');
  });

  it('marks the client that takes part in the active natillera', async () => {
    expect((await render({ id: 'c1', name: 'Ana', phone: null })).text()).not.toContain(
      'En la natillera',
    );
    expect((await render({ id: 'c1', name: 'Ana', phone: null }, 2026)).text()).toContain(
      'En la natillera 2026',
    );
  });

  it('asks to edit the client', async () => {
    const { fixture, element } = await render({ id: 'c1', name: 'Ana', phone: null });
    let edit = false;
    fixture.componentInstance.edit.subscribe(() => (edit = true));

    const button = element.querySelector<HTMLButtonElement>('button')!;
    button.click();

    expect(button.getAttribute('aria-label')).toBe('Editar a Ana');
    expect(edit).toBe(true);
  });
});
