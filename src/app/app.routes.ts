import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './context/auth/infra/adapter/router/auth.guard';
import { moduleEnabledGuard } from './context/system-module/infra/adapter/router/module-enabled.guard';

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
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      {
        path: 'home',
        title: $localize`:@@routes.home.title:Inicio · Natiamigos`,
        data: { module: 'HOME' },
        canActivate: [moduleEnabledGuard],
        loadComponent: () =>
          import('./context/home/ui/page/home/home.page').then((m) => m.HomePage),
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
