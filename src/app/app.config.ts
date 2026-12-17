import { ApplicationConfig, ErrorHandler, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { provideClientHydration } from '@angular/platform-browser';

import { routes } from './app.routes';
import { ErrorReporter } from './shared/domain/error/error-reporter';
import { ConsoleErrorReporter } from './shared/infra/adapter/console/console-error-reporter';
import { ReportingErrorHandler } from './shared/infra/adapter/console/reporting-error-handler';
import { AuthRepository } from './context/auth/domain/auth.repository';
import { HttpAuthRepository } from './context/auth/infra/adapter/http/http-auth.repository';
import { authInterceptor } from './context/auth/infra/adapter/http/auth.interceptor';
import { SystemModuleRepository } from './context/system-module/domain/system-module.repository';
import { HttpSystemModuleRepository } from './context/system-module/infra/adapter/http/http-system-module.repository';
import { NatilleraRepository } from './context/natillera/domain/natillera.repository';
import { HttpNatilleraRepository } from './context/natillera/infra/adapter/http/http-natillera.repository';
import { ClientRepository } from './context/client/domain/client.repository';
import { HttpClientRepository } from './context/client/infra/adapter/http/http-client.repository';
import {
  ClientListExporter,
  ClientListPrinter,
} from './context/client/domain/client-list-exporter';
import { ExcelClientListExporter } from './context/client/infra/adapter/excel/excel-client-list.exporter';
import { BrowserClientListPrinter } from './context/client/infra/adapter/print/browser-client-list.printer';
import { ContributionRepository } from './context/contribution/domain/contribution.repository';
import { HttpContributionRepository } from './context/contribution/infra/adapter/http/http-contribution.repository';
import { ConsolidatedExporter } from './context/contribution/domain/consolidated-exporter';
import { ExcelConsolidatedExporter } from './context/contribution/infra/adapter/excel/excel-consolidated.exporter';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: ErrorReporter, useClass: ConsoleErrorReporter },
    { provide: ErrorHandler, useClass: ReportingErrorHandler },
    provideRouter(routes),
    provideClientHydration(),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    { provide: AuthRepository, useClass: HttpAuthRepository },
    { provide: SystemModuleRepository, useClass: HttpSystemModuleRepository },
    { provide: NatilleraRepository, useClass: HttpNatilleraRepository },
    { provide: ClientRepository, useClass: HttpClientRepository },
    { provide: ClientListExporter, useClass: ExcelClientListExporter },
    { provide: ClientListPrinter, useClass: BrowserClientListPrinter },
    { provide: ContributionRepository, useClass: HttpContributionRepository },
    { provide: ConsolidatedExporter, useClass: ExcelConsolidatedExporter },
  ],
};
