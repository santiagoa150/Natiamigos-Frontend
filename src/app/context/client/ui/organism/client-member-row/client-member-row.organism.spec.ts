import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ClientMemberRow } from './client-member-row.organism';

async function render(inputs: { member: boolean; saving?: boolean; blocked?: boolean }) {
  const fixture = TestBed.createComponent(ClientMemberRow);
  fixture.componentRef.setInput('client', { id: 'c1', name: 'Ana Pérez', phone: '3001234567' });
  for (const [name, value] of Object.entries(inputs)) {
    fixture.componentRef.setInput(name, value);
  }
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    element,
    checkbox: element.querySelector<HTMLInputElement>('input[type=checkbox]')!,
    text: () => element.textContent?.replace(/\s+/g, ' ') ?? '',
  };
}

describe('ClientMemberRow', () => {
  it('checks the clients that take part in the natillera', async () => {
    const { checkbox, text } = await render({ member: true });

    expect(checkbox.checked).toBe(true);
    expect(checkbox.getAttribute('aria-label')).toBe('Ana Pérez participa en la natillera');
    expect(text()).toContain('Participa');
    expect(text()).toContain('300 123 4567');
  });

  it('emits whether the client is added or removed', async () => {
    const { fixture, checkbox } = await render({ member: false });
    const toggled: boolean[] = [];
    fixture.componentInstance.toggled.subscribe((adding) => toggled.push(adding));

    checkbox.click();

    expect(toggled).toEqual([true]);
  });

  it('says the change is being saved', async () => {
    const { checkbox, element, text } = await render({ member: true, saving: true, blocked: true });

    expect(checkbox.disabled).toBe(true);
    expect(text()).toContain('Guardando…');
    expect(text()).not.toContain('Participa');
    expect(element.querySelector('.opacity-50')).toBeNull();
  });

  it('fades a client that cannot change', async () => {
    const { checkbox, element } = await render({ member: false, blocked: true });

    expect(checkbox.disabled).toBe(true);
    expect(element.querySelector('label')!.className).toContain('cursor-not-allowed');
    expect(element.querySelectorAll('.opacity-50')).toHaveLength(2);
  });

  it('says when the client has no phone', async () => {
    const fixture = TestBed.createComponent(ClientMemberRow);
    fixture.componentRef.setInput('client', { id: 'c1', name: 'Ana', phone: null });
    fixture.componentRef.setInput('member', false);
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Sin teléfono');
  });
});
