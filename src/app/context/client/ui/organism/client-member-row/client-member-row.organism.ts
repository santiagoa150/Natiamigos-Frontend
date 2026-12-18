import { Component, computed, input, output } from '@angular/core';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { Client } from '../../../domain/client';
import { InitialsPipe } from '../../pipe/initials.pipe';
import { PhonePipe } from '../../pipe/phone.pipe';

/**
 * ClientMemberRow is a client in the list while the clients of the active natillera are being
 * chosen: a checkbox says whether it takes part in it, and changing it adds or removes the client.
 */
@Component({
  selector: 'app-client-member-row',
  imports: [Icon, InitialsPipe, PhonePipe],
  templateUrl: './client-member-row.organism.html',
  host: { class: 'block' },
})
export class ClientMemberRow {
  readonly client = input.required<Client>();
  /** Whether the client takes part in the natillera, or is about to. */
  readonly member = input.required<boolean>();
  /** Whether a change of this client is being saved. */
  readonly saving = input(false);
  /** Whether the client cannot change now: being saved, or the natillera is full or would be empty. */
  readonly blocked = input(false);

  /** The client is to be added (true) or removed (false). */
  readonly toggled = output<boolean>();

  /** Blocked by the natillera, not by a change being saved: shown faded. */
  protected readonly faded = computed(() => this.blocked() && !this.saving());

  protected readonly label = computed(() => {
    const name = this.client().name;
    return $localize`:@@clients.page.memberLabel:${name}:NAME: participa en la natillera`;
  });
}
