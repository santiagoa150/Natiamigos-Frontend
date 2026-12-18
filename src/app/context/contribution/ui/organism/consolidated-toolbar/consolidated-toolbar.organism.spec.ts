import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ConsolidatedToolbar } from './consolidated-toolbar.organism';

async function render(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(ConsolidatedToolbar);
  fixture.componentRef.setInput('year', 2025);
  fixture.componentRef.setInput('editable', true);
  for (const [name, value] of Object.entries(inputs)) {
    fixture.componentRef.setInput(name, value);
  }
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  return { fixture, element, text: () => element.textContent?.replace(/\s+/g, ' ') ?? '' };
}

describe('ConsolidatedToolbar', () => {
  it('updates the search as the user types', async () => {
    const { fixture, element } = await render({});
    const input = element.querySelector<HTMLInputElement>('input[type=search]')!;

    input.value = 'ana';
    input.dispatchEvent(new Event('input'));

    expect(fixture.componentInstance.search()).toBe('ana');
  });

  it('shows the search it is given', async () => {
    const { element } = await render({ search: 'beto' });

    expect(element.querySelector<HTMLInputElement>('input[type=search]')!.value).toBe('beto');
  });

  it('says a finished natillera can only be read', async () => {
    const { text } = await render({ editable: false });

    expect(text()).toContain('Solo lectura: la natillera 2025 ya finalizó.');
  });

  it('says nothing about saving until something changes', async () => {
    const { text } = await render({});

    expect(text()).not.toContain('Solo lectura');
    expect(text()).not.toContain('Guardando');
    expect(text()).not.toContain('Cambios guardados');
  });

  it('says the changes are being saved, before saying they were saved', async () => {
    const { text } = await render({ saving: true, saved: true });

    expect(text()).toContain('Guardando…');
    expect(text()).not.toContain('Cambios guardados');
  });

  it('says the changes were saved', async () => {
    const { text } = await render({ saved: true });

    expect(text()).toContain('Cambios guardados');
  });
});
