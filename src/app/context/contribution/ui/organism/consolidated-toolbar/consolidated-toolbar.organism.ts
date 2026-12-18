import { Component, input, model } from '@angular/core';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';

/**
 * ConsolidatedToolbar sits above the ledger: the search of clients by name, whether the ledger can
 * only be read, and whether the changes made are being saved or already saved.
 */
@Component({
  selector: 'app-consolidated-toolbar',
  imports: [Icon],
  templateUrl: './consolidated-toolbar.organism.html',
  host: { class: 'flex flex-col gap-3 sm:flex-row sm:items-center' },
})
export class ConsolidatedToolbar {
  /** The text the clients are searched by. */
  readonly search = model('');
  /** The year of the natillera, to say it already finished. */
  readonly year = input.required<number>();
  /** Whether the ledger can change; otherwise it is said to be read-only. */
  readonly editable = input.required<boolean>();
  /** Whether some change is still being saved. */
  readonly saving = input(false);
  /** Whether the changes made here were saved. */
  readonly saved = input(false);
}
