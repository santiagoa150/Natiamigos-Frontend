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
        path: 'home',
        title: $localize`:@@routes.home.title:Inicio · Natiamigos`,
        data: { module: 'HOME' },
        canActivate: [moduleEnabledGuard],
        loadComponent: () =>
          import('./context/home/ui/page/home/home.page').then((m) => m.HomePage),
      },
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
        path: 'no-modules',
        title: $localize`:@@routes.noModules.title:Sin módulos · Natiamigos`,
        loadComponent: () =>
          import('./context/shell/ui/page/no-modules/no-modules.page').then((m) => m.NoModulesPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
