import { Component, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AppError } from '../../../../../shared/domain/error/exception';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { PasswordInput } from '../../../../../shared/ui/atom/password-input/password-input.atom';
import { AuthStore } from '../../../app/auth.store';
import { safeReturnUrl } from '../../../domain/return-url';

/**
 * Translates an API error into a message the user can act on.
 */
function loginErrorMessage(error: AppError): string {
  switch (error.statusCode) {
    case 401:
      return $localize`:@@auth.login.error.credentials:El correo o la contraseña no son correctos. Revisa los datos e inténtalo de nuevo.`;
    case 403:
      return $localize`:@@auth.login.error.inactive:Tu usuario está desactivado. Habla con el administrador de la natillera para volver a entrar.`;
    case 429:
      return $localize`:@@auth.login.error.tooMany:Hiciste demasiados intentos seguidos. Espera un minuto y vuelve a intentarlo.`;
    case 0:
    case 408:
      return $localize`:@@auth.login.error.network:No pudimos conectarnos con el servidor. Revisa tu conexión a internet.`;
    case 400:
      return $localize`:@@auth.login.error.invalid:Revisa que el correo esté bien escrito.`;
    default:
      return $localize`:@@auth.login.error.unknown:Algo salió mal de nuestro lado. Inténtalo de nuevo en unos minutos.`;
  }
}

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, PasswordInput, Icon],
  templateUrl: './login.page.html',
})
export class LoginPage {
  private readonly fb = inject(FormBuilder);
  private readonly store = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly emailInput = viewChild<ElementRef<HTMLInputElement>>('emailInput');

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    rememberMe: [false],
  });

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  /** Changes on every failed attempt, so the error animation replays even with the same message. */
  protected readonly attempt = signal(0);
  protected readonly sessionExpired = this.route.snapshot.queryParamMap.get('reason') === 'expired';

  constructor() {
    afterNextRender(() => this.emailInput()?.nativeElement.focus());
  }

  protected submit(): void {
    if (this.submitting()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focus(this.form.controls.email.invalid ? '#email' : '#password');
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    const credentials = this.form.getRawValue();
    this.form.disable();

    this.store
      .login(credentials)
      .pipe(
        finalize(() => {
          this.submitting.set(false);
          this.form.enable();
        }),
      )
      .subscribe({
        next: () => {
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          void this.router.navigateByUrl(safeReturnUrl(returnUrl), { replaceUrl: true });
        },
        error: (error: AppError) => {
          this.errorMessage.set(loginErrorMessage(error));
          this.attempt.update((value) => value + 1);
          this.form.controls.password.reset();
          setTimeout(() => this.focus('#password'));
        },
      });
  }

  private focus(selector: string): void {
    this.host.nativeElement.querySelector<HTMLInputElement>(selector)?.focus();
  }
}
