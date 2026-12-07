import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { provideClientHydration } from '@angular/platform-browser';

import { routes } from './app.routes';
import { AuthRepository } from './context/auth/domain/auth.repository';
import { HttpAuthRepository } from './context/auth/infra/adapter/http/http-auth.repository';
import { authInterceptor } from './context/auth/infra/adapter/http/auth.interceptor';
import { SystemModuleRepository } from './context/system-module/domain/system-module.repository';
import { HttpSystemModuleRepository } from './context/system-module/infra/adapter/http/http-system-module.repository';
import { NatilleraRepository } from './context/natillera/domain/natillera.repository';
import { HttpNatilleraRepository } from './context/natillera/infra/adapter/http/http-natillera.repository';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideClientHydration(),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    { provide: AuthRepository, useClass: HttpAuthRepository },
    { provide: SystemModuleRepository, useClass: HttpSystemModuleRepository },
    { provide: NatilleraRepository, useClass: HttpNatilleraRepository },
  ],
};
