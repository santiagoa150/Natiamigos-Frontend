import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { button, query, textOf } from '../../../../../../testing/fakes';
import { SystemModuleStatus } from '../../../../system-module/app/system-module.store';
import { NavigationItem } from '../../../../system-module/domain/system-module';
import { Sidebar } from './sidebar.organism';

const navigation: NavigationItem[] = [
  { name: 'CLIENTS', icon: 'users', label: 'Clientes', route: '/clientes', isDefault: true },
  {
    name: 'CONSOLIDATED',
    icon: 'sheet',
    label: 'Consolidado',
    route: '/consolidado',
    isDefault: false,
  },
];

async function render(inputs: {
  status: SystemModuleStatus;
  navigation?: NavigationItem[];
  collapsed?: boolean;
  mode?: 'desktop' | 'drawer';
}) {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(Sidebar);
  fixture.componentRef.setInput('navigation', inputs.navigation ?? navigation);
  fixture.componentRef.setInput('status', inputs.status);
  fixture.componentRef.setInput('user', { id: 'u1', email: 'ana@natiamigos.test', expiresAt: 0 });
  fixture.componentRef.setInput('collapsed', inputs.collapsed ?? false);
  fixture.componentRef.setInput('mode', inputs.mode ?? 'desktop');
  await fixture.whenStable();
  const events: string[] = [];
  const sidebar = fixture.componentInstance;
  sidebar.retry.subscribe(() => events.push('retry'));
  sidebar.logout.subscribe(() => events.push('logout'));
  sidebar.toggleCollapse.subscribe(() => events.push('toggle'));
  sidebar.closeDrawer.subscribe(() => events.push('close'));
  sidebar.navigate.subscribe(() => events.push('navigate'));
  return { fixture, events };
}

describe('Sidebar', () => {
  it('shows the modules and the session', async () => {
    const { fixture, events } = await render({ status: 'ready' });

    expect(textOf(fixture)).toContain('Clientes');
    expect(textOf(fixture)).toContain('Consolidado');
    expect(textOf(fixture)).toContain('ana@natiamigos.test');
    expect(textOf(fixture)).toContain('AN');

    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    query<HTMLAnchorElement>(fixture, 'a[href="/clientes"]').click();
    button(fixture, 'Contraer menú').click();
    button(fixture, 'Cerrar sesión').click();

    expect(events).toEqual(['navigate', 'toggle', 'logout']);
  });

  it('only shows icons when collapsed', async () => {
    const { fixture } = await render({ status: 'ready', collapsed: true });

    expect(textOf(fixture)).toContain('Expandir menú');
    expect(textOf(fixture)).not.toContain('Sesión iniciada como');
  });

  it('says when no module is enabled', async () => {
    const { fixture } = await render({ status: 'ready', navigation: [] });

    expect(textOf(fixture)).toContain('Aún no hay módulos habilitados.');
  });

  it('offers to try again when the menu could not be loaded', async () => {
    const { fixture, events } = await render({ status: 'error' });
    expect(textOf(fixture)).toContain('No pudimos cargar el menú');

    button(fixture, 'Reintentar').click();

    expect(events).toEqual(['retry']);
  });

  it('offers to try again from the collapsed menu too', async () => {
    const { fixture, events } = await render({ status: 'error', collapsed: true });

    button(fixture, 'Reintentar').click();

    expect(events).toEqual(['retry']);
  });

  it('shows a placeholder while the menu loads', async () => {
    const { fixture } = await render({ status: 'loading' });

    expect(textOf(fixture)).not.toContain('Clientes');
  });

  it('closes as a drawer', async () => {
    const { fixture, events } = await render({ status: 'ready', mode: 'drawer' });

    expect(textOf(fixture)).not.toContain('Contraer menú');
    query<HTMLButtonElement>(fixture, 'button.btn-icon').click();

    expect(events).toEqual(['close']);
  });
});
