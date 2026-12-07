import { Component, inject, input, signal } from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { Icon } from '../icon/icon.atom';

/**
 * PasswordInput is a password field usable with reactive forms. It lets the user reveal the value
 * and warns when Caps Lock is on, a common cause of failed logins.
 */
@Component({
  selector: 'app-password-input',
  imports: [Icon],
  templateUrl: './password-input.atom.html',
})
export class PasswordInput implements ControlValueAccessor {
  private readonly ngControl = inject(NgControl, { optional: true, self: true });

  readonly inputId = input('password');
  readonly placeholder = input('');
  readonly autocomplete = input('current-password');
  readonly describedBy = input<string | null>(null);

  protected readonly value = signal('');
  protected readonly disabled = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly capsLockOn = signal(false);

  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() {
    if (this.ngControl) {
      this.ngControl.valueAccessor = this;
    }
  }

  protected get invalid(): boolean {
    return !!this.ngControl?.invalid && !!this.ngControl?.touched;
  }

  protected onInput(inputValue: string): void {
    this.value.set(inputValue);
    this.onChange(inputValue);
  }

  protected onKey(event: KeyboardEvent): void {
    if (typeof event.getModifierState === 'function') {
      this.capsLockOn.set(event.getModifierState('CapsLock'));
    }
  }

  protected onBlur(): void {
    this.capsLockOn.set(false);
    this.onTouched();
  }

  protected togglePasswordVisibility(): void {
    this.showPassword.update((current) => !current);
  }

  writeValue(value: string): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }
}
