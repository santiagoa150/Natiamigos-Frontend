import { Observable } from 'rxjs';
import { SystemModule } from './system-module';

/**
 * SystemModuleRepository is the port to the modules API.
 */
export abstract class SystemModuleRepository {
  /** Lists the enabled modules. */
  abstract getEnabled(): Observable<SystemModule[]>;
}
