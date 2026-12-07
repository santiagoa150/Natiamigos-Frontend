import { Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { NumberFormat, caretAfterClean, cleanNumber, formatNumber } from './number-input.format';

/**
 * NumberInput is a numeric field usable with reactive forms; its value is a number, or null when
 * empty. Unlike `<input type="number">` it only lets valid numbers be written: no leading zeros,
 * letters, signs or exponents, at most `decimals` decimals and `maxIntegerDigits` digits. It shows
 * them the Colombian way ("1.500.000", "2,5") and can show a prefix (e.g. "$") or a suffix
 * (e.g. "%") inside the field.
 */
@Component({
  selector: 'app-number-input',
  templateUrl: './number-input.atom.html',
  host: { class: 'block' },
})
export class NumberInput implements ControlValueAccessor {
  private readonly ngControl = inject(NgControl, { optional: true, self: true });
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  readonly inputId = input.required<string>();
  readonly describedBy = input<string | null>(null);
  readonly placeholder = input('');
  readonly decimals = input(0);
  readonly grouping = input(false);
  readonly maxIntegerDigits = input(10);
  readonly prefix = input<string | null>(null);
  readonly suffix = input<string | null>(null);

  protected readonly text = signal('');
  protected readonly disabled = signal(false);

  private readonly format = computed<NumberFormat>(() => ({
    decimals: this.decimals(),
    grouping: this.grouping(),
    maxIntegerDigits: this.maxIntegerDigits(),
  }));

  private onChange: (value: number | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() {
    if (this.ngControl) {
      this.ngControl.valueAccessor = this;
    }
  }

  protected get invalid(): boolean {
    return !!this.ngControl?.invalid && !!this.ngControl?.touched;
  }

  protected onInput(): void {
    const element = this.field().nativeElement;
    const raw = element.value;
    const caret = element.selectionStart ?? raw.length;
    const { text, value } = cleanNumber(raw, this.format());

    // The DOM is updated right away (not only through the signal) so a rejected character never
    // shows up, even when the cleaned text equals the previous one.
    element.value = text;
    this.text.set(text);
    const position = caretAfterClean(raw, caret, this.format());
    element.setSelectionRange(position, position);
    this.onChange(value);
  }

  protected onBlur(): void {
    // Drops a trailing decimal separator, e.g. "2," → "2".
    const { value } = cleanNumber(this.text(), this.format());
    this.text.set(formatNumber(value, this.format()));
    this.onTouched();
  }

  writeValue(value: number | null): void {
    this.text.set(formatNumber(value, this.format()));
  }

  registerOnChange(fn: (value: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }
}
