import { Component, input, model, output } from '@angular/core';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { Client } from '../../../../client/domain/client';
import { ClientPicker } from '../../../../client/ui/organism/client-picker/client-picker.organism';

/** Whether the clients copied from a finished natillera are being loaded, ready or failed. */
export type ClientsLoadStatus = 'loading' | 'ready' | 'error';

/** How the chosen clients differ from those of the natillera the form was copied from. */
export interface ClientsChange {
  readonly added: number;
  readonly removed: number;
}

/**
 * NatilleraClientsChooser chooses the clients of a new natillera. When the natillera copies a
 * finished one, its clients come chosen once loaded, and it says how many were added and removed
 * since then.
 */
@Component({
  selector: 'app-natillera-clients-chooser',
  imports: [Icon, ClientPicker],
  templateUrl: './natillera-clients-chooser.organism.html',
  host: { class: 'mt-2 block border-t border-secondary-100 pt-5' },
})
export class NatilleraClientsChooser {
  /** The clients chosen. */
  readonly clients = model<readonly Client[]>([]);
  /** Whether the clients copied from the previous natillera are being loaded. */
  readonly status = input<ClientsLoadStatus>('ready');
  /** The most clients that can be chosen, or null while the limit is not valid. */
  readonly limit = input<number | null>(null);
  readonly disabled = input(false);
  /** How the clients changed since the natillera copied, if one was. */
  readonly change = input<ClientsChange | null>(null);
  /** The year of the natillera copied, if one was. */
  readonly previousYear = input<number | null>(null);
  /** Why the chosen clients cannot be used, if they cannot. */
  readonly error = input<string | null>(null);

  /** The clients of the previous natillera are to be loaded again. */
  readonly retry = output();
}
