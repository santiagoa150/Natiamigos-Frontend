import { Component } from '@angular/core';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';

/**
 * NoModulesPage is shown when the user is logged in but no module is enabled.
 */
@Component({
  selector: 'app-no-modules-page',
  imports: [Icon],
  templateUrl: './no-modules.page.html',
})
export class NoModulesPage {}
