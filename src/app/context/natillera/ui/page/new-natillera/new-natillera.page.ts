import { DecimalPipe } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, finalize, map } from 'rxjs';
import { AppError } from '../../../../../shared/domain/error/exception';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { NumberInput } from '../../../../../shared/ui/atom/number-input/number-input.atom';
import { CopCurrencyPipe } from '../../../../../shared/ui/pipe/cop-currency.pipe';
import { ClientDirectory } from '../../../../client/app/client-directory';
import { Client } from '../../../../client/domain/client';
import { ClientPicker } from '../../../../client/ui/organism/client-picker/client-picker.organism';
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
const MAX_CLIENTS = 10_000;

/** How the natillera is started: from scratch, or copying the terms of a finished one. */
type StartSource =
  { readonly mode: 'scratch' } | { readonly mode: 'copy'; readonly from: Natillera };

type TermKey = Exclude<keyof NatilleraDraft, 'year' | 'clientIds'>;

type ClientsLoadStatus = 'loading' | 'ready' | 'error';

/** A term of the form: how it is entered, explained and validated. */
interface TermField {
  readonly key: TermKey;
  readonly kind: 'money' | 'days' | 'percentage' | 'count';
  readonly label: string;
  readonly hint: string;
}

interface TermGroup {
  readonly title: string;
  readonly fields: readonly TermField[];
  /** Whether the group also chooses the clients of the natillera. */
  readonly withClients?: boolean;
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
 * NewNatilleraPage starts a natillera, either from scratch or from a finished one whose terms and
 * clients are copied into the form so they can be reviewed and edited before creating it. Without a
 * valid `desde` query param it offers both options.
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
    ClientPicker,
  ],
  templateUrl: './new-natillera.page.html',
})
export class NewNatilleraPage {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly clientDirectory = inject(ClientDirectory);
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
    clientLimit: this.fb.control<number | null>(null, [
      Validators.required,
      integer,
      Validators.min(1),
      Validators.max(MAX_CLIENTS),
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
    {
      title: $localize`:@@natillera.new.group.clients:Clientes`,
      withClients: true,
      fields: [
        {
          key: 'clientLimit',
          kind: 'count',
          label: $localize`:@@natillera.new.field.clientLimit:Límite de clientes`,
          hint: $localize`:@@natillera.new.field.clientLimitHint:Lo máximo de clientes que pueden participar en la natillera.`,
        },
      ],
    },
  ];

  /** Digits allowed before the decimal separator, by kind of term. */
  protected readonly maxDigits: Readonly<Record<TermField['kind'], number>> = {
    money: String(MAX_AMOUNT).length,
    days: String(MAX_DAYS).length,
    percentage: 3,
    count: String(MAX_CLIENTS).length,
  };

  protected readonly suffixes: Readonly<Record<TermField['kind'], string | null>> = {
    money: null,
    days: $localize`:@@natillera.new.field.daysUnit:días`,
    percentage: '%',
    count: $localize`:@@natillera.new.field.clientsUnit:clientes`,
  };

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  /** The clients chosen to take part in the natillera. */
  protected readonly clients = signal<readonly Client[]>([]);
  /** Whether the clients copied from the previous natillera are being loaded. */
  protected readonly clientsStatus = signal<ClientsLoadStatus>('ready');
  private clientsLoad: Subscription | null = null;

  private readonly clientLimit = toSignal(this.form.controls.clientLimit.valueChanges, {
    initialValue: null,
  });

  /** The client limit typed in the form, or null while it is not a valid limit. */
  protected readonly validClientLimit = computed(() => {
    const limit = this.clientLimit();
    return typeof limit === 'number' &&
      Number.isInteger(limit) &&
      limit >= 1 &&
      limit <= MAX_CLIENTS
      ? limit
      : null;
  });

  /** Why the chosen clients cannot be used, or null if they can. */
  protected readonly clientsError = computed<string | null>(() => {
    const count = this.clients().length;
    const limit = this.validClientLimit();
    if (limit !== null && count > limit) {
      return $localize`:@@natillera.new.error.clientLimitExceeded:Elegiste ${count}:COUNT: clientes, pero el límite es ${limit}:LIMIT:. Quita clientes o sube el límite.`;
    }
    return null;
  });

  private readonly formStatus = toSignal(this.form.statusChanges, {
    initialValue: this.form.status,
  });

  /**
   * What is still missing to create the natillera, or null when it can be created. The create
   * button stays disabled until then, and this tells the user why.
   */
  protected readonly missingRequirement = computed<string | null>(() => {
    if (this.submitting()) {
      return null;
    }
    if (this.clientsStatus() === 'loading') {
      return $localize`:@@natillera.new.missing.loadingClients:Cargando los clientes de la natillera anterior…`;
    }
    if (this.clientsStatus() === 'error') {
      return $localize`:@@natillera.new.missing.clientsError:Carga de nuevo los clientes de la natillera anterior.`;
    }
    if (this.formStatus() !== 'VALID') {
      return $localize`:@@natillera.new.missing.terms:Completa todos los datos de la natillera con valores válidos.`;
    }
    if (this.clients().length === 0) {
      return $localize`:@@natillera.new.missing.clients:Elige al menos un cliente.`;
    }
    if (this.clientsError()) {
      return $localize`:@@natillera.new.missing.clientLimit:Hay más clientes elegidos que el límite.`;
    }
    return null;
  });

  protected readonly clientsChanged = computed(() => {
    const change = this.clientsChange();
    return change !== null && (change.added > 0 || change.removed > 0);
  });

  /** How the chosen clients differ from those of the natillera the form was copied from. */
  protected readonly clientsChange = computed(() => {
    const previous = this.previous();
    if (!previous || this.clientsStatus() !== 'ready') {
      return null;
    }
    const before = new Set(previous.clientIds);
    const now = new Set(this.clients().map(({ id }) => id));
    return {
      added: [...now].filter((id) => !before.has(id)).length,
      removed: [...before].filter((id) => !now.has(id)).length,
    };
  });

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

  protected retryClients(): void {
    const previous = this.previous();
    if (previous) {
      this.loadClientsOf(previous);
    }
  }

  protected errorOf(key: Exclude<keyof NatilleraDraft, 'clientIds'>): string | null {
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
    if (key === 'clientLimit') {
      return $localize`:@@natillera.new.error.clientLimit:Escribe un número entero de clientes entre 1 y ${MAX_CLIENTS}:MAX:.`;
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
    // The button is disabled until the natillera can be created; this guards other ways to submit.
    if (this.submitting() || this.missingRequirement() !== null) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    const draft: NatilleraDraft = {
      ...(this.form.getRawValue() as Omit<NatilleraDraft, 'clientIds'>),
      clientIds: this.clients().map(({ id }) => id),
    };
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
    this.clientsLoad?.unsubscribe();
    this.clients.set([]);
    this.clientsStatus.set('ready');
    if (source?.mode === 'copy') {
      const from = source.from;
      this.form.reset({
        year,
        minimumMonthlyContribution: from.minimumMonthlyContribution,
        penaltyFreeDays: from.penaltyFreeDays,
        latePenaltyPerWeek: from.latePenaltyPerWeek,
        loanInterestPercentage: from.loanInterestPercentage,
        managementFee: from.managementFee,
        clientLimit: from.clientLimit,
      });
      this.loadClientsOf(from);
    } else {
      this.form.reset({ year });
    }
    this.errorMessage.set(null);
  }

  /** Chooses the clients of the natillera the form is copied from, so they can be kept or changed. */
  private loadClientsOf(natillera: Natillera): void {
    this.clientsLoad?.unsubscribe();
    this.clientsStatus.set('loading');
    this.clientsLoad = this.clientDirectory
      .allOfNatillera(natillera.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (clients) => {
          this.clients.set(clients);
          this.clientsStatus.set('ready');
        },
        error: () => this.clientsStatus.set('error'),
      });
  }
}
