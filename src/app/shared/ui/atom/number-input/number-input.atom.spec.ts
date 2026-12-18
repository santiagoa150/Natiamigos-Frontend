import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { beforeEach, describe, expect, it } from 'vitest';
import { query, textOf } from '../../../../../testing/fakes';
import { NumberInput } from './number-input.atom';

@Component({
  imports: [NumberInput, ReactiveFormsModule],
  template: `<app-number-input
    inputId="fee"
    prefix="$"
    suffix="COP"
    [grouping]="true"
    [decimals]="1"
    [formControl]="control"
  />`,
})
class Host {
  readonly control = new FormControl<number | null>(1500000, Validators.required);
}

describe('NumberInput', () => {
  let host: Host;
  let fixture: ReturnType<typeof TestBed.createComponent<Host>>;
  let input: HTMLInputElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await fixture.whenStable();
    input = query<HTMLInputElement>(fixture, 'input');
  });

  const type = (text: string) => {
    input.value = text;
    input.setSelectionRange(text.length, text.length);
    input.dispatchEvent(new Event('input'));
  };

  it('shows the value the Colombian way, with its prefix and suffix', () => {
    expect(input.value).toBe('1.500.000');
    expect(input.getAttribute('inputmode')).toBe('decimal');
    expect(textOf(fixture)).toContain('$');
    expect(textOf(fixture)).toContain('COP');
  });

  it('only lets valid numbers be written, and writes the number into the form', () => {
    type('25a00,55');

    expect(input.value).toBe('2.500,5');
    expect(host.control.value).toBe(2500.5);
  });

  it('drops a trailing decimal separator when the field loses focus', async () => {
    type('2,');
    input.dispatchEvent(new Event('blur'));
    await fixture.whenStable();

    expect(input.value).toBe('2');
    expect(host.control.value).toBe(2);
    expect(host.control.touched).toBe(true);
  });

  it('is empty for no value, invalid once touched, and follows the disabled state', async () => {
    host.control.setValue(null);
    host.control.markAsTouched();
    fixture.detectChanges();

    expect(input.value).toBe('');
    expect(input.getAttribute('aria-invalid')).toBe('true');

    host.control.disable();
    fixture.detectChanges();

    expect(input.disabled).toBe(true);
  });
});

describe('NumberInput without a form', () => {
  it('works as a plain integer field', async () => {
    const fixture = TestBed.createComponent(NumberInput);
    fixture.componentRef.setInput('inputId', 'n');
    await fixture.whenStable();
    const input = query<HTMLInputElement>(fixture, 'input');

    input.value = '012';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));

    expect(input.getAttribute('inputmode')).toBe('numeric');
    expect(input.getAttribute('aria-invalid')).toBe('false');
  });
});
