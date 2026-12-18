import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { NEVER, Observable, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aJwt } from '../../../../../../testing/fakes';
import { failWith } from '../../../../../../testing/repositories';
import { AuthRepository } from '../../../domain/auth.repository';
import { LoginCredentials } from '../../../domain/auth-user';
import { LoginPage } from './login.page';

@Component({ template: 'home' })
class Home {}

describe('LoginPage', () => {
  const repository = {
    login: vi.fn<(credentials: LoginCredentials) => Observable<string>>(),
    refresh: vi.fn(),
    logout: vi.fn(),
  };
  let harness: RouterTestingHarness;

  beforeEach(() => {
    vi.clearAllMocks();
    repository.login.mockReturnValue(
      of(aJwt({ sub: 'u1', email: 'ana@natiamigos.test', exp: 2_000_000_000 })),
    );
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', component: LoginPage },
          { path: 'clientes', component: Home },
          { path: '', component: Home },
        ]),
        { provide: AuthRepository, useValue: repository },
      ],
    });
  });

  async function open(url = '/login') {
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    await harness.fixture.whenStable();
  }

  const element = () => harness.routeNativeElement as HTMLElement;
  const text = () => element().textContent?.replace(/\s+/g, ' ') ?? '';
  const stable = () => harness.fixture.whenStable();
  const type = (selector: string, value: string) => {
    const input = element().querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  const submit = async () => {
    element().querySelector('form')!.dispatchEvent(new Event('submit'));
    await stable();
  };
  const fill = () => {
    type('#email', 'ana@natiamigos.test');
    type('#password', 'secret');
  };

  it('logs in and goes back to the page the user came from', async () => {
    await open('/login?returnUrl=%2Fclientes');
    fill();
    element().querySelector<HTMLInputElement>('input[type=checkbox]')!.click();

    await submit();

    expect(repository.login).toHaveBeenCalledWith({
      email: 'ana@natiamigos.test',
      password: 'secret',
      rememberMe: true,
    });
    expect(TestBed.inject(Router).url).toBe('/clientes');
  });

  it('never goes to another site after logging in', async () => {
    await open('/login?returnUrl=https:%2F%2Fevil.example');
    fill();

    await submit();

    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('asks for the email and the password', async () => {
    await open();

    await submit();

    expect(text()).toContain('Escribe tu correo electrónico.');
    expect(text()).toContain('Escribe tu contraseña.');
    expect(document.activeElement?.id).toBe('email');

    type('#email', 'ana@natiamigos.test');
    await submit();

    expect(document.activeElement?.id).toBe('password');
    expect(repository.login).not.toHaveBeenCalled();
  });

  it('says when the session expired', async () => {
    await open('/login?reason=expired');

    expect(text()).toContain('Tu sesión terminó por seguridad');
  });

  it.each([
    [401, 'El correo o la contraseña no son correctos'],
    [403, 'Tu usuario está desactivado'],
    [429, 'Hiciste demasiados intentos seguidos'],
    [0, 'No pudimos conectarnos con el servidor'],
    [408, 'No pudimos conectarnos con el servidor'],
    [400, 'Revisa que el correo esté bien escrito'],
    [500, 'Algo salió mal de nuestro lado'],
  ])('explains an answer %s from the API, emptying the password', async (status, message) => {
    repository.login.mockReturnValue(failWith(status));
    await open();
    fill();
    await stable();

    await submit();
    await new Promise((resolve) => setTimeout(resolve));

    expect(text()).toContain(message);
    expect(element().querySelector<HTMLInputElement>('#password')!.value).toBe('');
    expect(TestBed.inject(Router).url).toBe('/login');
  });

  it('shows it is logging in and ignores another submit meanwhile', async () => {
    repository.login.mockReturnValue(NEVER);
    await open();
    fill();

    await submit();
    await submit();

    expect(text()).toContain('Ingresando…');
    expect(repository.login).toHaveBeenCalledTimes(1);
  });
});
