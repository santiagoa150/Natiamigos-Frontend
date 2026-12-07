import { DecimalPipe } from '@angular/common';
import { Component, ElementRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, map } from 'rxjs';
import { AppError } from '../../../../../shared/domain/error/exception';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { NumberInput } from '../../../../../shared/ui/atom/number-input/number-input.atom';
import { CopCurrencyPipe } from '../../../../../shared/ui/pipe/cop-currency.pipe';
import { NatilleraStore } from '../../../app/natillera.store';
import { Natillera, NatilleraDraft } from '../../../domain/natillera';
import { NATILLERA_URL } from '../../../infra/adapter/router/no-active-natillera.guard';
import {
  NatilleraStartOptions,
  START_FROM_SCRATCH,
} from '../../organism/natillera-start-options/natillera-start-options.organism';

const MIN_YEAR = 2000;
const MAX_YEAR = 2100;
const MAX_AMOUNT = 2_147_483_647;
const MAX_DAYS = 31;

/** How the natillera is started: from scratch, or copying the terms of a finished one. */
type StartSource =
  { readonly mode: 'scratch' } | { readonly mode: 'copy'; readonly from: Natillera };

type TermKey = Exclude<keyof NatilleraDraft, 'year'>;

/** A term of the form: how it is entered, explained and validated. */
interface TermField {
  readonly key: TermKey;
  readonly kind: 'money' | 'days' | 'percentage';
  readonly label: string;
  readonly hint: string;
}

interface TermGroup {
  readonly title: string;
  readonly fields: readonly TermField[];
}

const integer: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  control.value === null || Number.isInteger(control.value) ? null : { integer: true };

const maxTwoDecimals: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value as number | null;
  return value === null || Math.abs(value * 100 - Math.round(value * 100)) < 1e-9
    ? null
    : { decimals: true };
};

/**
 * Translates an API error into a message the user can act on.
 */
function createErrorMessage(error: AppError): string {
  switch (error.statusCode) {
    case 409:
      return $localize`:@@natillera.new.error.conflict:Ya existe una natillera para ese año o ya hay una natillera activa. Recarga la página para ver la información actualizada.`;
    case 403:
      return $localize`:@@natillera.new.error.forbidden:Tu rol no tiene permiso para crear natilleras.`;
    case 400:
      return $localize`:@@natillera.new.error.invalid:Algunos datos no son válidos. Revísalos e inténtalo de nuevo.`;
    case 0:
    case 408:
      return $localize`:@@natillera.new.error.network:No pudimos conectarnos con el servidor. Revisa tu conexión a internet.`;
    default:
      return $localize`:@@natillera.new.error.unknown:Algo salió mal de nuestro lado. Inténtalo de nuevo en unos minutos.`;
  }
}

/**
 * NewNatilleraPage starts a natillera, either from scratch or from a finished one whose terms are
 * copied into the form so they can be reviewed and edited before creating it. Without a valid
 * `desde` query param it offers both options.
 */
@Component({
  selector: 'app-new-natillera-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    Icon,
    NumberInput,
    DecimalPipe,
    CopCurrencyPipe,
    NatilleraStartOptions,
  ],
  templateUrl: './new-natillera.page.html',
})
export class NewNatilleraPage {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly store = inject(NatilleraStore);

  private readonly from = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(map((params) => params.get('desde'))),
    { initialValue: null },
  );

  /** The way the natillera is started, or null while the user has not chosen one. */
  protected readonly source = computed<StartSource | null>(() => {
    const from = this.from();
    if (from === START_FROM_SCRATCH) {
      return { mode: 'scratch' };
    }
    const previous = this.store
      .all()
      .find((natillera) => String(natillera.year) === from && natillera.status === 'FINISHED');
    return previous ? { mode: 'copy', from: previous } : null;
  });

  protected readonly previous = computed(() => {
    const source = this.source();
    return source?.mode === 'copy' ? source.from : null;
  });

  protected readonly form = this.fb.group({
    year: this.fb.control<number | null>(null, [
      Validators.required,
      integer,
      Validators.min(MIN_YEAR),
      Validators.max(MAX_YEAR),
      (control: AbstractControl): ValidationErrors | null =>
        typeof control.value === 'number' && this.store.hasYear(control.value)
          ? { taken: true }
          : null,
    ]),
    minimumMonthlyContribution: this.fb.control<number | null>(null, [
      Validators.required,
      integer,
      Validators.min(0),
      Validators.max(MAX_AMOUNT),
    ]),
    penaltyFreeDays: this.fb.control<number | null>(null, [
      Validators.required,
      integer,
      Validators.min(0),
      Validators.max(MAX_DAYS),
    ]),
    latePenaltyPerWeek: this.fb.control<number | null>(null, [
      Validators.required,
      integer,
      Validators.min(0),
      Validators.max(MAX_AMOUNT),
    ]),
    loanInterestPercentage: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(0),
      Validators.max(100),
      maxTwoDecimals,
    ]),
    managementFee: this.fb.control<number | null>(null, [
      Validators.required,
      integer,
      Validators.min(0),
      Validators.max(MAX_AMOUNT),
    ]),
  });

  protected readonly groups: readonly TermGroup[] = [
    {
      title: $localize`:@@natillera.new.group.contributions:Aportes y multas`,
      fields: [
        {
          key: 'minimumMonthlyContribution',
          kind: 'money',
          label: $localize`:@@natillera.new.field.contribution:Cuota mínima mensual`,
          hint: $localize`:@@natillera.new.field.contributionHint:Lo mínimo que cada socio aporta cada mes.`,
        },
        {
          key: 'penaltyFreeDays',
          kind: 'days',
          label: $localize`:@@natillera.new.field.penaltyFreeDays:Días sin multa`,
          hint: $localize`:@@natillera.new.field.penaltyFreeDaysHint:Plazo para pagar la cuota del mes sin multa.`,
        },
        {
          key: 'latePenaltyPerWeek',
          kind: 'money',
          label: $localize`:@@natillera.new.field.latePenalty:Multa por semana de atraso`,
          hint: $localize`:@@natillera.new.field.latePenaltyHint:Se cobra por cada semana que la cuota se paga tarde, pasados los días sin multa.`,
        },
      ],
    },
    {
      title: $localize`:@@natillera.new.group.loans:Préstamos`,
      fields: [
        {
          key: 'loanInterestPercentage',
          kind: 'percentage',
          label: $localize`:@@natillera.new.field.loanInterest:Interés mensual de préstamos`,
          hint: $localize`:@@natillera.new.field.loanInterestHint:Lo que pagan cada mes los préstamos que hace la natillera a sus socios.`,
        },
      ],
    },
    {
      title: $localize`:@@natillera.new.group.administration:Administración`,
      fields: [
        {
          key: 'managementFee',
          kind: 'money',
          label: $localize`:@@natillera.new.field.commission:Comisión por manejo`,
          hint: $localize`:@@natillera.new.field.commissionHint:Valor fijo que cobra la administración por manejar la natillera.`,
        },
      ],
    },
  ];

  /** Digits allowed before the decimal separator, by kind of term. */
  protected readonly maxDigits: Readonly<Record<TermField['kind'], number>> = {
    money: String(MAX_AMOUNT).length,
    days: String(MAX_DAYS).length,
    percentage: 3,
  };

  protected readonly suffixes: Readonly<Record<TermField['kind'], string | null>> = {
    money: null,
    days: $localize`:@@natillera.new.field.daysUnit:días`,
    percentage: '%',
  };

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  constructor() {
    // Fills the form for the chosen way of starting: the copied terms, or empty ones.
    effect(() => {
      const source = this.source();
      untracked(() => this.fill(source));
    });
  }

  /** Whether the user changed a copied term, to highlight what is different from last year. */
  protected changed(key: TermKey): boolean {
    const previous = this.previous();
    return previous !== null && this.form.controls[key].value !== previous[key];
  }

  protected restore(key: TermKey): void {
    const previous = this.previous();
    if (previous) {
      this.form.controls[key].setValue(previous[key]);
    }
  }

  protected errorOf(key: keyof NatilleraDraft): string | null {
    const control = this.form.controls[key];
    if (!control.touched || !control.errors) {
      return null;
    }
    const errors = control.errors;
    if (errors['required']) {
      return key === 'year'
        ? $localize`:@@natillera.new.error.yearRequired:Escribe el año de la natillera.`
        : $localize`:@@natillera.new.error.required:Escribe un valor.`;
    }
    if (key === 'year') {
      return errors['taken']
        ? $localize`:@@natillera.new.error.yearTaken:Ya existe la natillera de ${control.value}:YEAR:.`
        : $localize`:@@natillera.new.error.yearRange:Escribe un año entre ${MIN_YEAR}:MIN: y ${MAX_YEAR}:MAX:.`;
    }
    if (key === 'penaltyFreeDays') {
      return $localize`:@@natillera.new.error.days:Escribe un número entero de días entre 0 y ${MAX_DAYS}:MAX:.`;
    }
    if (
      key === 'minimumMonthlyContribution' ||
      key === 'latePenaltyPerWeek' ||
      key === 'managementFee'
    ) {
      return errors['min']
        ? $localize`:@@natillera.new.error.negative:El valor no puede ser negativo.`
        : $localize`:@@natillera.new.error.money:Escribe un valor en pesos, sin centavos.`;
    }
    return errors['decimals']
      ? $localize`:@@natillera.new.error.decimals:Usa máximo 2 decimales.`
      : $localize`:@@natillera.new.error.percentage:Escribe un porcentaje entre 0 y 100.`;
  }

  protected submit(): void {
    if (this.submitting()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.host.nativeElement.querySelector<HTMLInputElement>('.ng-invalid input')?.focus();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    const draft = this.form.getRawValue() as NatilleraDraft;
    this.form.disable();

    this.store
      .create(draft)
      .pipe(
        finalize(() => {
          this.submitting.set(false);
          this.form.enable();
        }),
      )
      .subscribe({
        next: () => void this.router.navigateByUrl(NATILLERA_URL, { replaceUrl: true }),
        error: (error: AppError) => this.errorMessage.set(createErrorMessage(error)),
      });
  }

  private fill(source: StartSource | null): void {
    const year = this.store.suggestedYear();
    if (source?.mode === 'copy') {
      const from = source.from;
      this.form.reset({
        year,
        minimumMonthlyContribution: from.minimumMonthlyContribution,
        penaltyFreeDays: from.penaltyFreeDays,
        latePenaltyPerWeek: from.latePenaltyPerWeek,
        loanInterestPercentage: from.loanInterestPercentage,
        managementFee: from.managementFee,
      });
    } else {
      this.form.reset({ year });
    }
    this.errorMessage.set(null);
  }
}
