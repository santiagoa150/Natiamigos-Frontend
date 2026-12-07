import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './context/auth/infra/adapter/router/auth.guard';
import { defaultModuleGuard } from './context/system-module/infra/adapter/router/default-module.guard';
import { moduleEnabledGuard } from './context/system-module/infra/adapter/router/module-enabled.guard';
import { noActiveNatilleraGuard } from './context/natillera/infra/adapter/router/no-active-natillera.guard';

export const routes: Routes = [
  {
    path: 'login',
    title: $localize`:@@routes.login.title:Ingresar · Natiamigos`,
    canActivate: [guestGuard],
    loadComponent: () => import('./context/auth/ui/page/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./context/shell/ui/layout/shell/shell.layout').then((m) => m.ShellLayout),
    children: [
      { path: '', pathMatch: 'full', canActivate: [defaultModuleGuard], children: [] },
      {
        path: 'natillera',
        title: $localize`:@@routes.natillera.title:Natillera · Natiamigos`,
        data: { module: 'NATILLERA' },
        canActivate: [moduleEnabledGuard],
        loadComponent: () =>
          import('./context/natillera/ui/page/natillera/natillera.page').then(
            (m) => m.NatilleraPage,
          ),
      },
      {
        path: 'natillera/nueva',
        title: $localize`:@@routes.newNatillera.title:Nueva natillera · Natiamigos`,
        data: { module: 'NATILLERA' },
        canActivate: [moduleEnabledGuard, noActiveNatilleraGuard],
        loadComponent: () =>
          import('./context/natillera/ui/page/new-natillera/new-natillera.page').then(
            (m) => m.NewNatilleraPage,
          ),
      },
      {
        path: 'clientes',
        title: $localize`:@@routes.clients.title:Clientes · Natiamigos`,
        data: { module: 'CLIENTS' },
        canActivate: [moduleEnabledGuard],
        loadComponent: () =>
          import('./context/client/ui/page/clients/clients.page').then((m) => m.ClientsPage),
      },
      {
        path: 'clientes/:clientId',
        title: $localize`:@@routes.clientDetail.title:Detalle del cliente · Natiamigos`,
        data: { module: ['CLIENTS', 'CONSOLIDATED'] },
        canActivate: [moduleEnabledGuard],
        loadComponent: () =>
          import('./context/client/ui/page/client-detail/client-detail.page').then(
            (m) => m.ClientDetailPage,
          ),
      },
      {
        path: 'mis-aportes',
        title: $localize`:@@routes.myContributions.title:Mis aportes · Natiamigos`,
        data: { module: 'SAVINGS' },
        canActivate: [moduleEnabledGuard],
        loadComponent: () =>
          import('./context/contribution/ui/page/my-contributions/my-contributions.page').then(
            (m) => m.MyContributionsPage,
          ),
      },
      {
        path: 'consolidado',
        title: $localize`:@@routes.consolidated.title:Consolidado · Natiamigos`,
        data: { module: 'CONSOLIDATED' },
        canActivate: [moduleEnabledGuard],
        loadComponent: () =>
          import('./context/contribution/ui/page/consolidated/consolidated.page').then(
            (m) => m.ConsolidatedPage,
          ),
      },
      {
        path: 'no-modules',
        title: $localize`:@@routes.noModules.title:Sin módulos · Natiamigos`,
        loadComponent: () =>
          import('./context/shell/ui/page/no-modules/no-modules.page').then((m) => m.NoModulesPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
