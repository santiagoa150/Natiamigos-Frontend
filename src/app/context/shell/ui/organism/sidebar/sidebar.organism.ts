import { Component, computed, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { AuthUser } from '../../../../auth/domain/auth-user';
import { NavigationItem } from '../../../../system-module/domain/system-module';
import { SystemModuleStatus } from '../../../../system-module/app/system-module.store';

/**
 * Sidebar shows the navigation built from the enabled modules, plus the session.
 */
@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, Icon],
  templateUrl: './sidebar.organism.html',
  host: { class: 'block h-full' },
})
export class Sidebar {
  readonly navigation = input.required<NavigationItem[]>();
  readonly status = input.required<SystemModuleStatus>();
  readonly user = input<AuthUser | null>(null);
  readonly collapsed = input(false);
  /** Shows the collapse button (desktop) or the close button (mobile drawer). */
  readonly mode = input<'desktop' | 'drawer'>('desktop');

  readonly retry = output();
  readonly logout = output();
  readonly toggleCollapse = output();
  readonly closeDrawer = output();
  readonly navigate = output();

  protected readonly initials = computed(() =>
    (this.user()?.email ?? '?').slice(0, 2).toUpperCase(),
  );
}
