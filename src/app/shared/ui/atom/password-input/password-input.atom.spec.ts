import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { beforeEach, describe, expect, it } from 'vitest';
import { query, textOf } from '../../../../../testing/fakes';
import { PasswordInput } from './password-input.atom';

@Component({
  imports: [PasswordInput, ReactiveFormsModule],
  template: `<app-password-input inputId="pwd" placeholder="Clave" [formControl]="control" />`,
})
class Host {
  readonly control = new FormControl('secret', {
    nonNullable: true,
    validators: Validators.required,
  });
}

describe('PasswordInput', () => {
  let host: Host;
  let fixture: ReturnType<typeof TestBed.createComponent<Host>>;
  let input: HTMLInputElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await fixture.whenStable();
    input = query<HTMLInputElement>(fixture, 'input');
  });

  it('shows the value of the form, hidden', () => {
    expect(input.value).toBe('secret');
    expect(input.type).toBe('password');
    expect(input.id).toBe('pwd');
    expect(input.placeholder).toBe('Clave');
  });

  it('writes what the user types into the form', () => {
    input.value = 'new-secret';
    input.dispatchEvent(new Event('input'));

    expect(host.control.value).toBe('new-secret');
  });

  it('reveals and hides the password', async () => {
    const toggle = query<HTMLButtonElement>(fixture, 'button');
    expect(textOf(fixture)).toContain('Mostrar contraseña');

    toggle.click();
    await fixture.whenStable();

    expect(input.type).toBe('text');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(textOf(fixture)).toContain('Ocultar contraseña');
  });

  it('warns while Caps Lock is on, until the field loses focus', async () => {
    const key = new KeyboardEvent('keydown', { key: 'A', modifierCapsLock: true });
    input.dispatchEvent(key);
    await fixture.whenStable();

    expect(textOf(fixture)).toContain('Bloq Mayús está activado');

    input.dispatchEvent(new Event('blur'));
    await fixture.whenStable();

    expect(textOf(fixture)).not.toContain('Bloq Mayús');
    expect(host.control.touched).toBe(true);
  });

  it('ignores key events that cannot tell the Caps Lock state', async () => {
    const event = new Event('keyup');
    input.dispatchEvent(event);
    await fixture.whenStable();

    expect(textOf(fixture)).not.toContain('Bloq Mayús');
  });

  it('marks itself invalid once touched with an invalid value, and follows the disabled state', async () => {
    host.control.setValue('');
    host.control.markAsTouched();
    host.control.disable();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(input.getAttribute('aria-invalid')).toBe('false');
    expect(input.disabled).toBe(true);

    host.control.enable();
    host.control.setValue(null as unknown as string);
    fixture.detectChanges();

    expect(input.value).toBe('');
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });
});

describe('PasswordInput without a form', () => {
  it('works as a plain field', async () => {
    const fixture = TestBed.createComponent(PasswordInput);
    await fixture.whenStable();
    const input = query<HTMLInputElement>(fixture, 'input');

    input.value = 'x';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));

    expect(input.id).toBe('password');
    expect(input.autocomplete).toBe('current-password');
  });
});
