import { Component, inject } from '@angular/core';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { NatilleraStore } from '../../../app/natillera.store';
import { NatilleraTerms } from '../../organism/natillera-terms/natillera-terms.organism';
import { NatilleraStartOptions } from '../../organism/natillera-start-options/natillera-start-options.organism';

/**
 * NatilleraPage shows the natillera the user is looking at (the active one by default) and its
 * configuration. When no natillera is active it offers to start one.
 */
@Component({
  selector: 'app-natillera-page',
  imports: [Icon, NatilleraTerms, NatilleraStartOptions],
  templateUrl: './natillera.page.html',
})
export class NatilleraPage {
  protected readonly store = inject(NatilleraStore);

  protected retry(): void {
    void this.store.load(true);
  }
}
