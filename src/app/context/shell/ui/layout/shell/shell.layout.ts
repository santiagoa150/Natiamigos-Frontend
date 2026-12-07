import { isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { AuthStore } from '../../../../auth/app/auth.store';
import { SystemModuleStore } from '../../../../system-module/app/system-module.store';
import { Sidebar } from '../../organism/sidebar/sidebar.organism';

const COLLAPSED_STORAGE_KEY = 'natiamigos.sidebar.collapsed';

/**
 * ShellLayout is the frame of every authenticated page: sidebar (a drawer on small screens),
 * top bar and content.
 */
@Component({
  selector: 'app-shell-layout',
  imports: [RouterOutlet, Sidebar, Icon],
  templateUrl: './shell.layout.html',
  host: { '(document:keydown.escape)': 'mobileOpen.set(false)' },
})
export class ShellLayout {
  private readonly router = inject(Router);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly auth = inject(AuthStore);
  protected readonly modules = inject(SystemModuleStore);

  protected readonly mobileOpen = signal(false);
  protected readonly collapsed = signal(
    this.isBrowser && localStorage.getItem(COLLAPSED_STORAGE_KEY) === 'true',
  );

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  protected readonly pageTitle = computed(
    () => this.modules.navigation().find((item) => this.url().startsWith(item.route))?.label ?? '',
  );

  constructor() {
    void this.modules.load();
    effect(() => {
      this.url();
      this.mobileOpen.set(false);
    });
  }

  protected toggleCollapse(): void {
    this.collapsed.update((value) => !value);
    if (this.isBrowser) {
      localStorage.setItem(COLLAPSED_STORAGE_KEY, String(this.collapsed()));
    }
  }

  protected retry(): void {
    void this.modules.load(true);
  }

  protected logout(): void {
    this.auth.logout().subscribe({
      complete: () => {
        this.modules.reset();
        void this.router.navigate(['/login'], { replaceUrl: true });
      },
    });
  }
}
