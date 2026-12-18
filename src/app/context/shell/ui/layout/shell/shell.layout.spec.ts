import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Observable, firstValueFrom, of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorReporter } from '../../../../../shared/domain/error/error-reporter';
import { aJwt, aNatillera } from '../../../../../../testing/fakes';
import { InMemoryNatilleraRepository } from '../../../../../../testing/repositories';
import { AuthStore } from '../../../../auth/app/auth.store';
import { AuthRepository } from '../../../../auth/domain/auth.repository';
import { NatilleraStore } from '../../../../natillera/app/natillera.store';
import { NatilleraRepository } from '../../../../natillera/domain/natillera.repository';
import { NatilleraSwitcher } from '../../../../natillera/ui/organism/natillera-switcher/natillera-switcher.organism';
import { SystemModuleStore } from '../../../../system-module/app/system-module.store';
import { SystemModule } from '../../../../system-module/domain/system-module';
import { SystemModuleRepository } from '../../../../system-module/domain/system-module.repository';
import { Sidebar } from '../../organism/sidebar/sidebar.organism';
import { ShellLayout } from './shell.layout';

@Component({ template: 'page' })
class Page {}

const module = (name: string): SystemModule => ({
  name,
  icon: 'x',
  enabled: true,
  isDefault: false,
});

describe('ShellLayout', () => {
  const modules = { getEnabled: vi.fn<() => Observable<SystemModule[]>>() };
  const auth = { login: vi.fn(), refresh: vi.fn(), logout: vi.fn(() => of(undefined)) };
  let natilleras: InMemoryNatilleraRepository;
  let harness: RouterTestingHarness;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    modules.getEnabled.mockReturnValue(of([module('NATILLERA'), module('CLIENTS')]));
    auth.login.mockReturnValue(
      of(aJwt({ sub: 'u1', email: 'ana@natiamigos.test', exp: 2_000_000_000 })),
    );
    natilleras = new InMemoryNatilleraRepository([
      aNatillera({ id: 'n26', year: 2026 }),
      aNatillera({ id: 'n25', year: 2025, status: 'FINISHED' }),
    ]);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', component: Page },
          { path: '', component: ShellLayout, children: [{ path: 'clientes', component: Page }] },
        ]),
        { provide: SystemModuleRepository, useValue: modules },
        { provide: AuthRepository, useValue: auth },
        { provide: NatilleraRepository, useValue: natilleras },
        { provide: ErrorReporter, useValue: { error: vi.fn(), warn: vi.fn() } },
      ],
    });
  });

  afterEach(() => {
    localStorage.clear();
  });

  async function open() {
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/clientes');
    await harness.fixture.whenStable();
  }

  const element = () => harness.fixture.nativeElement as HTMLElement;
  const text = () => element().textContent?.replace(/\s+/g, ' ') ?? '';
  const stable = () => harness.fixture.whenStable();
  const buttonWith = (label: string) =>
    [...element().querySelectorAll('button')].find((each) => each.textContent?.includes(label))!;
  const sidebar = (index = 0) =>
    harness.fixture.debugElement.queryAll(By.directive(Sidebar))[index]
      .componentInstance as Sidebar;

  it('loads the modules and the natilleras, naming the page from the navigation', async () => {
    await open();

    expect(text()).toContain('Clientes');
    expect(text()).toContain('page');
    expect(TestBed.inject(NatilleraStore).status()).toBe('ready');
    expect(harness.fixture.debugElement.queryAll(By.directive(NatilleraSwitcher))).toHaveLength(1);
  });

  it('does not load the natilleras for roles without their module', async () => {
    modules.getEnabled.mockReturnValue(of([module('CLIENTS')]));
    const getAll = vi.spyOn(natilleras, 'getAll');

    await open();

    expect(getAll).not.toHaveBeenCalled();
    expect(harness.fixture.debugElement.queryAll(By.directive(NatilleraSwitcher))).toHaveLength(0);
  });

  it('warns while looking at a finished natillera, until going back to the current one', async () => {
    await open();

    TestBed.inject(NatilleraStore).select(2025);
    await stable();

    expect(text()).toContain('Estás consultando la natillera 2025, que ya finalizó.');

    buttonWith('Volver a la natillera 2026').click();
    await stable();

    expect(text()).not.toContain('Estás consultando');
  });

  it('lets the user stop looking at a finished natillera when none is active', async () => {
    natilleras.natilleras = [aNatillera({ id: 'n25', year: 2025, status: 'FINISHED' })];
    await open();

    TestBed.inject(NatilleraStore).select(2025);
    await stable();
    buttonWith('Dejar de consultarla').click();
    await stable();

    expect(text()).not.toContain('Estás consultando');
  });

  it('switches the natillera and retries loading from the top bar', async () => {
    await open();
    const switcher = harness.fixture.debugElement.query(By.directive(NatilleraSwitcher))
      .componentInstance as NatilleraSwitcher;
    const getAll = vi.spyOn(natilleras, 'getAll');

    switcher.selectYear.emit(2025);
    switcher.retry.emit();
    await stable();

    expect(TestBed.inject(NatilleraStore).selected()?.year).toBe(2025);
    expect(getAll).toHaveBeenCalled();
  });

  it('remembers whether the sidebar is collapsed', async () => {
    await open();

    sidebar().toggleCollapse.emit();
    await stable();

    expect(sidebar().collapsed()).toBe(true);
    expect(localStorage.getItem('natiamigos.sidebar.collapsed')).toBe('true');
  });

  it('opens the menu as a drawer, closed by its button, the backdrop, Escape or navigating', async () => {
    await open();
    const drawerOpen = () => element().querySelector('[role=dialog]') !== null;

    buttonWith('Abrir menú').click();
    await stable();
    expect(drawerOpen()).toBe(true);
    sidebar(1).closeDrawer.emit();
    await stable();
    expect(drawerOpen()).toBe(false);

    buttonWith('Abrir menú').click();
    await stable();
    buttonWith('Cerrar menú').click();
    await stable();
    expect(drawerOpen()).toBe(false);

    buttonWith('Abrir menú').click();
    await stable();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await stable();
    expect(drawerOpen()).toBe(false);

    buttonWith('Abrir menú').click();
    await stable();
    sidebar(1).navigate.emit();
    await stable();
    expect(drawerOpen()).toBe(false);
  });

  it('retries loading the modules', async () => {
    await open();

    sidebar().retry.emit();
    await stable();

    expect(modules.getEnabled).toHaveBeenCalledTimes(2);
  });

  it('logs out, forgetting the modules and the natilleras', async () => {
    await firstValueFrom(
      TestBed.inject(AuthStore).login({ email: 'a@b.c', password: 'x', rememberMe: false }),
    );
    await open();

    sidebar().logout.emit();
    await stable();

    expect(auth.logout).toHaveBeenCalled();
    expect(TestBed.inject(SystemModuleStore).status()).toBe('idle');
    expect(TestBed.inject(NatilleraStore).status()).toBe('idle');
    expect(TestBed.inject(Router).url).toBe('/login');
  });
});
