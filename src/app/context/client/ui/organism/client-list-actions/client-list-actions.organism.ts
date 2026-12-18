import { Component, input, output } from '@angular/core';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { Natillera } from '../../../../natillera/domain/natillera';

/** What can be done with the whole list of a natillera's clients. */
export type ClientListAction = 'download' | 'print';

/**
 * ClientListActions heads the list of a natillera's clients: how many it has out of its limit, and
 * the buttons to choose them, print the list or download it as an Excel file.
 */
@Component({
  selector: 'app-client-list-actions',
  imports: [Icon],
  templateUrl: './client-list-actions.organism.html',
  // The actions and their alert are laid out by the page, as its own children.
  host: { class: 'contents' },
})
export class ClientListActions {
  readonly natillera = input.required<Natillera>();
  /** Whether its clients can be chosen: only those of the active natillera. */
  readonly canManage = input(false);
  /** The action being done, if any; the others wait for it. */
  readonly busy = input<ClientListAction | null>(null);
  /** The last action that failed, if any. */
  readonly failed = input<ClientListAction | null>(null);

  readonly manage = output();
  readonly print = output();
  readonly download = output();
}
