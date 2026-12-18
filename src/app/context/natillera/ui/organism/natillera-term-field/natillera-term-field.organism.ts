import { DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NumberInput } from '../../../../../shared/ui/atom/number-input/number-input.atom';
import { CopCurrencyPipe } from '../../../../../shared/ui/pipe/cop-currency.pipe';
import { Natillera, NatilleraDraft } from '../../../domain/natillera';

/** A term of a natillera, that is, everything in its draft but its year and its clients. */
export type TermKey = Exclude<keyof NatilleraDraft, 'year' | 'clientIds'>;

/** How a term is entered: pesos, days, a percentage or a count of clients. */
export type TermKind = 'money' | 'days' | 'percentage' | 'count';

/** A term of the form: how it is entered and explained. */
export interface TermField {
  readonly key: TermKey;
  readonly kind: TermKind;
  readonly label: string;
  readonly hint: string;
  /** Digits allowed before the decimal separator. */
  readonly maxDigits: number;
  /** The unit written after the value, if any. */
  readonly suffix: string | null;
}

/**
 * NatilleraTermField is a term of a new natillera: its field, what it means and why its value is
 * not valid. When the natillera copies a finished one, a changed term is marked, with the value it
 * had then and a button to use it again.
 */
@Component({
  selector: 'app-natillera-term-field',
  imports: [ReactiveFormsModule, NumberInput, DecimalPipe, CopCurrencyPipe],
  templateUrl: './natillera-term-field.organism.html',
  host: { class: 'flex flex-col gap-1.5' },
})
export class NatilleraTermField {
  readonly field = input.required<TermField>();
  readonly control = input.required<FormControl<number | null>>();
  /** The natillera the terms were copied from, if any. */
  readonly previous = input<Natillera | null>(null);
  /** Why the value is not valid, once the field was touched. */
  readonly error = input<string | null>(null);

  /** Whether the user changed the copied term, to highlight what is different from last year. */
  protected changed(): boolean {
    const previous = this.previous();
    return previous !== null && this.control().value !== previous[this.field().key];
  }

  /** Uses the value the term had in the natillera it was copied from. */
  protected restore(): void {
    const previous = this.previous();
    if (previous) {
      this.control().setValue(previous[this.field().key]);
    }
  }
}
