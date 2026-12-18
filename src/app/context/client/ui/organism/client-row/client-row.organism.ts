import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { Client } from '../../../domain/client';
import { InitialsPipe } from '../../pipe/initials.pipe';
import { PhonePipe } from '../../pipe/phone.pipe';

/**
 * ClientRow is a client in the list: its initials, name and phone, linking to its detail, with a
 * button to edit it.
 */
@Component({
  selector: 'app-client-row',
  imports: [Icon, RouterLink, InitialsPipe, PhonePipe],
  templateUrl: './client-row.organism.html',
  host: {
    class: 'group flex items-center gap-4 px-5 py-4 transition hover:bg-secondary-50 sm:px-6',
  },
})
export class ClientRow {
  readonly client = input.required<Client>();
  /** The year of the active natillera, to mark that the client takes part in it; null to not mark it. */
  readonly memberOf = input<number | null>(null);

  /** The client is to be edited. */
  readonly edit = output();

  protected readonly detailLabel = computed(() => {
    const name = this.client().name;
    return $localize`:@@clients.page.detail:Ver el detalle de ${name}:NAME:`;
  });

  protected readonly editLabel = computed(() => {
    const name = this.client().name;
    return $localize`:@@clients.page.edit:Editar a ${name}:NAME:`;
  });
}
