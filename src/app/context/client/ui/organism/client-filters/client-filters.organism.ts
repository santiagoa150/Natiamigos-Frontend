import { Component, input, model } from '@angular/core';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { Natillera } from '../../../../natillera/domain/natillera';

/** Value of the natillera filter that lists every client. */
export const ALL_CLIENTS = 'todos';

/**
 * ClientFilters chooses which clients are listed: those of a natillera or every client, and the
 * text they are searched by (name or phone).
 */
@Component({
  selector: 'app-client-filters',
  imports: [Icon],
  templateUrl: './client-filters.organism.html',
  host: { class: 'flex flex-col gap-3 sm:flex-row' },
})
export class ClientFilters {
  /** The natillera that can be filtered by; without one only the search shows. */
  readonly natillera = input<Natillera | null>(null);
  /** The id of the natillera whose clients are listed, or {@link ALL_CLIENTS}. */
  readonly filter = model<string>(ALL_CLIENTS);
  /** The text the clients are searched by. */
  readonly search = model('');

  protected readonly ALL_CLIENTS = ALL_CLIENTS;
}
