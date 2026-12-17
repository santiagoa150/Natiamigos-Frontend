import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ErrorReporter } from '../../../shared/domain/error/error-reporter';
import { NavigationItem, SystemModule } from '../domain/system-module';
import { MODULE_CATALOG } from '../domain/system-module-catalog';
import { SystemModuleRepository } from '../domain/system-module.repository';

export type SystemModuleStatus = 'idle' | 'loading' | 'ready' | 'error';

/**
 * SystemModuleStore loads the enabled modules once and derives the navigation from them, in the order
 * the API returns them (the order set for the user's role).
 */
@Injectable({ providedIn: 'root' })
export class SystemModuleStore {
  private readonly repository = inject(SystemModuleRepository);
  private readonly reporter = inject(ErrorReporter);

  private readonly modules = signal<SystemModule[]>([]);
  private pending: Promise<void> | null = null;

  readonly status = signal<SystemModuleStatus>('idle');

  readonly navigation = computed<NavigationItem[]>(() =>
    this.modules()
      .filter((module) => module.enabled)
      .flatMap((module) => {
        const entry = MODULE_CATALOG[module.name];
        if (!entry) {
          this.reporter.warn(
            'SystemModuleStore',
            `Module "${module.name}" has no page yet; skipped.`,
          );
          return [];
        }
        return [
          {
            name: module.name,
            icon: module.icon,
            label: entry.label,
            route: entry.route,
            isDefault: module.isDefault,
          },
        ];
      }),
  );

  /**
   * Loads the modules. Concurrent calls share the same request; once loaded, only `force` reloads.
   */
  load(force = false): Promise<void> {
    if (this.status() === 'ready' && !force) {
      return Promise.resolve();
    }
    this.pending ??= (async () => {
      this.status.set('loading');
      try {
        this.modules.set(await firstValueFrom(this.repository.getEnabled()));
        this.status.set('ready');
      } catch {
        this.status.set('error');
      } finally {
        this.pending = null;
      }
    })();
    return this.pending;
  }

  isEnabled(name: string): boolean {
    return this.navigation().some((item) => item.name === name);
  }

  /** The route of the module the user lands on: the default one, or the first one if it has no page. */
  defaultRoute(): string | null {
    const navigation = this.navigation();
    return (navigation.find((item) => item.isDefault) ?? navigation[0])?.route ?? null;
  }

  reset(): void {
    this.modules.set([]);
    this.status.set('idle');
  }
}
