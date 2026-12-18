import { Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, finalize, map } from 'rxjs';
import { AppError } from '../../../../../shared/domain/error/exception';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { NumberInput } from '../../../../../shared/ui/atom/number-input/number-input.atom';
import { ClientDirectory } from '../../../../client/app/client-directory';
import { Client } from '../../../../client/domain/client';
import { NatilleraStore } from '../../../app/natillera.store';
import { Natillera, NatilleraDraft } from '../../../domain/natillera';
import { NATILLERA_URL } from '../../../infra/adapter/router/no-active-natillera.guard';
import {
  ClientsChange,
  ClientsLoadStatus,
  NatilleraClientsChooser,
} from '../../organism/natillera-clients-chooser/natillera-clients-chooser.organism';
import {
  NatilleraStartOptions,
  START_FROM_SCRATCH,
} from '../../organism/natillera-start-options/natillera-start-options.organism';
import { NatilleraTermField } from '../../organism/natillera-term-field/natillera-term-field.organism';
import {
  MAX_AMOUNT,
  MAX_CLIENTS,
  MAX_DAYS,
  MAX_YEAR,
  MIN_YEAR,
  TERM_GROUPS,
  createErrorMessage,
  fieldError,
  integer,
  maxTwoDecimals,
} from './new-natillera.terms';

/** How the natillera is started: from scratch, or copying the terms of a finished one. */
type StartSource =
  { readonly mode: 'scratch' } | { readonly mode: 'copy'; readonly from: Natillera };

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
    NatilleraStartOptions,
    NatilleraTermField,
    NatilleraClientsChooser,
  ],
  templateUrl: './new-natillera.page.html',
})
export class NewNatilleraPage {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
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

  protected readonly groups = TERM_GROUPS;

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
  protected readonly clientsChange = computed<ClientsChange | null>(() => {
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

  protected retryClients(): void {
    const previous = this.previous();
    if (previous) {
      this.loadClientsOf(previous);
    }
  }

  protected errorOf(key: Exclude<keyof NatilleraDraft, 'clientIds'>): string | null {
    return fieldError(key, this.form.controls[key]);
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
