import {
  Component,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { AppError } from '../../../../../shared/domain/error/exception';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import {
  Client,
  ClientDraft,
  cleanName,
  cleanPhone,
  formatPhone,
  isValidPhone,
} from '../../../domain/client';
import { ClientRepository } from '../../../domain/client.repository';

const NAME_MIN_LENGTH = 2;
const NAME_MAX_LENGTH = 100;

const name = (control: AbstractControl<string>): ValidationErrors | null => {
  const length = cleanName(control.value).length;
  return length >= NAME_MIN_LENGTH && length <= NAME_MAX_LENGTH ? null : { name: true };
};

const phone = (control: AbstractControl<string>): ValidationErrors | null =>
  control.value.trim() === '' || isValidPhone(control.value) ? null : { phone: true };

/**
 * NatilleraToJoin is the active natillera a new client can join while it is registered.
 */
export interface NatilleraToJoin {
  readonly year: number;
  /** Whether it already has as many clients as its limit allows. */
  readonly full: boolean;
}

/**
 * Translates an API error into a message the user can act on.
 */
function createErrorMessage(error: AppError, joining: NatilleraToJoin | null): string {
  if (error.statusCode === 409 && joining) {
    return $localize`:@@client.form.error.cannotJoin:La natillera ${joining.year}:YEAR: ya no tiene cupo o ya no está activa. Recarga la página y revisa la lista de clientes antes de intentarlo de nuevo.`;
  }
  switch (error.statusCode) {
    case 400:
      return $localize`:@@client.form.error.invalid:Revisa el nombre y el teléfono e inténtalo de nuevo.`;
    case 403:
      return $localize`:@@client.form.error.forbidden:Tu rol no tiene permiso para registrar o editar clientes.`;
    case 404:
      return $localize`:@@client.form.error.notFound:Este cliente ya no existe. Recarga la página.`;
    case 0:
    case 408:
      return $localize`:@@client.form.error.network:No pudimos conectarnos con el servidor. Revisa tu conexión a internet.`;
    default:
      return $localize`:@@client.form.error.unknown:Algo salió mal de nuestro lado. Inténtalo de nuevo en unos minutos.`;
  }
}

/**
 * ClientForm registers a client (its name and, optionally, its phone) or, given a `client`, edits
 * them. Given a `natilleraToJoin`, a new client can also join the active natillera, if it is not
 * full. It is not a `<form>`, so it can be placed inside another form (e.g. while creating a
 * natillera): Enter saves the client without submitting the outer form.
 */
@Component({
  selector: 'app-client-form',
  imports: [ReactiveFormsModule, Icon],
  templateUrl: './client-form.organism.html',
})
export class ClientForm {
  private readonly repository = inject(ClientRepository);

  /** Prefix of the element ids, so the form can appear more than once on a page. */
  readonly idPrefix = input('client');
  /** The client to edit; when null, a new client is registered. */
  readonly client = input<Client | null>(null);
  /** The active natillera a new client can join; null when it cannot join any. */
  readonly natilleraToJoin = input<NatilleraToJoin | null>(null);
  /** A new client joined the natilleraToJoin; emitted just before `created`. */
  readonly joined = output<Client>();
  readonly created = output<Client>();
  readonly updated = output<Client>();
  readonly cancelled = output();

  private readonly nameInput = viewChild.required<ElementRef<HTMLInputElement>>('nameInput');

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, name]],
    phone: ['', phone],
  });

  private readonly formStatus = toSignal(this.form.statusChanges, {
    initialValue: this.form.status,
  });
  private readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  /** Whether the form holds the same name and phone the edited client already has. */
  private readonly unchanged = computed(() => {
    const client = this.client();
    const { name = '', phone = '' } = this.formValue();
    return (
      client !== null &&
      cleanName(name) === client.name &&
      cleanPhone(phone) === (client.phone ?? '')
    );
  });

  /**
   * The save button stays disabled until the name (and the phone, if given) are valid and, when
   * editing, until something changed.
   */
  protected readonly canSave = computed(() => this.formStatus() === 'VALID' && !this.unchanged());

  /** Where a new client can join the active natillera; never while editing. */
  protected readonly joinOffer = computed(() => (this.client() ? null : this.natilleraToJoin()));
  /** Whether the new client joins the active natillera: by default, when it has room. */
  protected readonly joinNatillera = linkedSignal(() => this.joinOffer()?.full === false);

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  constructor() {
    // Fills the form with the client being edited, its phone written the way it is read.
    effect(() => {
      const client = this.client();
      untracked(() => {
        if (client) {
          this.form.reset({ name: client.name, phone: formatPhone(client.phone) });
        }
      });
    });
    afterNextRender(() => this.nameInput().nativeElement.select());
  }

  protected errorOf(key: 'name' | 'phone'): string | null {
    const control = this.form.controls[key];
    if (!control.touched || !control.errors) {
      return null;
    }
    return key === 'name'
      ? $localize`:@@client.form.error.name:Escribe un nombre de entre 2 y 100 caracteres.`
      : $localize`:@@client.form.error.phone:Escribe un teléfono de 7 a 15 dígitos, por ejemplo 300 123 4567.`;
  }

  /** Enter saves the client instead of submitting a form around it. */
  protected submitOnEnter(event: Event): void {
    event.preventDefault();
    this.submit();
  }

  protected submit(): void {
    if (this.submitting()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.unchanged()) {
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    const { name, phone } = this.form.getRawValue();
    const draft: ClientDraft = {
      name: cleanName(name),
      phone: phone.trim() === '' ? null : phone.trim(),
    };
    const editing = this.client();
    const offer = this.joinOffer();
    const joining = offer !== null && !offer.full && this.joinNatillera() ? offer : null;
    const request = editing
      ? this.repository.update(editing.id, draft)
      : this.repository.create(draft, joining !== null);
    request.pipe(finalize(() => this.submitting.set(false))).subscribe({
      next: (client) => {
        if (editing) {
          this.updated.emit(client);
        } else {
          this.form.reset();
          if (joining) {
            this.joined.emit(client);
          }
          this.created.emit(client);
        }
      },
      error: (error: AppError) => this.errorMessage.set(createErrorMessage(error, joining)),
    });
  }
}
