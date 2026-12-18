import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { ClientRepository } from '../../../../client/domain/client.repository';
import {
  ClientsChange,
  ClientsLoadStatus,
  NatilleraClientsChooser,
} from './natillera-clients-chooser.organism';

async function render(
  inputs: {
    status?: ClientsLoadStatus;
    change?: ClientsChange | null;
    previousYear?: number | null;
    error?: string | null;
  } = {},
) {
  const fixture = TestBed.createComponent(NatilleraClientsChooser);
  for (const [name, value] of Object.entries(inputs)) {
    fixture.componentRef.setInput(name, value);
  }
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  return { fixture, element, text: () => element.textContent?.replace(/\s+/g, ' ') ?? '' };
}

describe('NatilleraClientsChooser', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ClientRepository,
          useValue: { search: () => of({ items: [], total: 0, page: 1, pageSize: 8 }) },
        },
      ],
    });
  });

  it('waits for the clients of the natillera copied', async () => {
    const { element, text } = await render({ status: 'loading' });

    expect(element.querySelector('[aria-busy=true]')).not.toBeNull();
    expect(text()).toContain('Cargando los clientes de la natillera anterior…');
    expect(element.querySelector('app-client-picker')).toBeNull();
  });

  it('asks to load them again when they could not be loaded', async () => {
    const { fixture, element, text } = await render({ status: 'error' });
    let retried = false;
    fixture.componentInstance.retry.subscribe(() => (retried = true));

    element.querySelector<HTMLButtonElement>('button')!.click();

    expect(text()).toContain('No pudimos cargar los clientes de la natillera anterior.');
    expect(retried).toBe(true);
  });

  it('chooses the clients once they are ready', async () => {
    const { element } = await render();

    expect(element.querySelector('app-client-picker')).not.toBeNull();
  });

  it('says how the clients changed since the natillera copied', async () => {
    const { text } = await render({ change: { added: 2, removed: 1 }, previousYear: 2025 });

    expect(text()).toContain('Respecto a 2025: 2 nuevos y 1 quitados.');
  });

  it('says nothing when the clients did not change', async () => {
    const { text } = await render({ change: { added: 0, removed: 0 }, previousYear: 2025 });

    expect(text()).not.toContain('Respecto a');
  });

  it('says why the chosen clients cannot be used', async () => {
    const { element } = await render({ error: 'Hay demasiados.' });

    expect(element.querySelector('#clients-error')!.textContent?.trim()).toBe('Hay demasiados.');
  });
});
