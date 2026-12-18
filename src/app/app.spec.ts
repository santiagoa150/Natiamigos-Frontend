import { TestBed } from '@angular/core/testing';
import { Route, provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  it('renders the page of the route', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('router-outlet')).not.toBeNull();
  });
});

describe('routes', () => {
  const all = (list: Route[]): Route[] =>
    list.flatMap((route) => [route, ...all(route.children ?? [])]);

  it('loads every page lazily', async () => {
    const pages = all(routes).filter((route) => route.loadComponent);

    const components = await Promise.all(pages.map((route) => route.loadComponent!()));

    expect(components.every(Boolean)).toBe(true);
    expect(pages.map(({ path }) => path)).toEqual([
      'login',
      '',
      'natillera',
      'natillera/nueva',
      'clientes',
      'clientes/:clientId',
      'mis-aportes',
      'consolidado',
      'no-modules',
    ]);
  });

  it('guards each page with the module it belongs to', () => {
    const modules = Object.fromEntries(
      all(routes)
        .filter((route) => route.data?.['module'])
        .map((route) => [route.path, route.data!['module']]),
    );

    expect(modules).toEqual({
      natillera: 'NATILLERA',
      'natillera/nueva': 'NATILLERA',
      clientes: 'CLIENTS',
      'clientes/:clientId': ['CLIENTS', 'CONSOLIDATED'],
      'mis-aportes': 'SAVINGS',
      consolidado: 'CONSOLIDATED',
    });
  });
});
