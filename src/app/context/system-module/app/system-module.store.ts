import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { NavigationItem, SystemModule } from '../domain/system-module';
import { MODULE_CATALOG } from '../domain/system-module-catalog';
import { SystemModuleRepository } from '../domain/system-module.repository';

export type SystemModuleStatus = 'idle' | 'loading' | 'ready' | 'error';

/**
 * SystemModuleStore loads the enabled modules once and derives the navigation from them.
 */
@Injectable({ providedIn: 'root' })
export class SystemModuleStore {
  private readonly repository = inject(SystemModuleRepository);

  private readonly modules = signal<SystemModule[]>([]);
  private pending: Promise<void> | null = null;

  readonly status = signal<SystemModuleStatus>('idle');

  readonly navigation = computed<NavigationItem[]>(() =>
    this.modules()
      .filter((module) => module.enabled)
      .flatMap((module) => {
        const entry = MODULE_CATALOG[module.name];
        if (!entry) {
          console.warn(`[SystemModuleStore] Module "${module.name}" has no page yet; skipped.`);
          return [];
        }
        return [{ name: module.name, icon: module.icon, label: entry.label, route: entry.route }];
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

  firstRoute(): string | null {
    return this.navigation()[0]?.route ?? null;
  }

  reset(): void {
    this.modules.set([]);
    this.status.set('idle');
  }
}
