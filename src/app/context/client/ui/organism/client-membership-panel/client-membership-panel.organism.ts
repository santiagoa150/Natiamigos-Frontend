import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { Natillera } from '../../../../natillera/domain/natillera';

/** The API's code for a client that cannot leave the natillera because it already has contributions. */
export const CLIENT_HAS_CONTRIBUTIONS = 'CLIENT_HAS_CONTRIBUTIONS';

/** A change to the natillera's clients that could not be saved. */
export interface MembershipFailure {
  readonly name: string;
  /** Whether the client was being added (true) or removed (false). */
  readonly adding: boolean;
  readonly statusCode: number;
  readonly code?: string;
}

/**
 * ClientMembershipPanel heads the list while the clients of the active natillera are being chosen:
 * how many it has out of its limit, the button that ends choosing, and why the last change could
 * not be saved.
 */
@Component({
  selector: 'app-client-membership-panel',
  imports: [Icon, RouterLink],
  templateUrl: './client-membership-panel.organism.html',
  // The panel and its alert are laid out by the page, as its own children.
  host: { class: 'contents' },
})
export class ClientMembershipPanel {
  readonly natillera = input.required<Natillera>();
  /** How many clients the natillera has, counting the changes being saved. */
  readonly memberCount = input.required<number>();
  /** The last change that could not be saved, if any. */
  readonly failure = input<MembershipFailure | null>(null);
  /** Whether the user can open the consolidated, where contributions are deleted. */
  readonly canSeeConsolidated = input(false);

  /** Choosing the clients ended. */
  readonly done = output();
  /** The failure was dismissed. */
  readonly dismissed = output();

  /** Whether the client could not leave because it already has contributions. */
  protected readonly blockedByContributions = computed(
    () => this.failure()?.code === CLIENT_HAS_CONTRIBUTIONS,
  );

  /** Why the last change to the natillera's clients could not be saved. */
  protected readonly message = computed(() => {
    const failure = this.failure();
    if (!failure) {
      return null;
    }
    const { name, adding, statusCode, code } = failure;
    if (code === CLIENT_HAS_CONTRIBUTIONS) {
      const year = this.natillera().year;
      return $localize`:@@clients.page.member.error.hasContributions:No pudimos quitar a ${name}:NAME: de la natillera ${year}:YEAR: porque ya tiene abonos registrados en ella. Para quitarlo, primero borra sus abonos en el consolidado.`;
    }
    switch (statusCode) {
      case 409:
        return adding
          ? $localize`:@@clients.page.member.error.full:No pudimos agregar a ${name}:NAME:: la natillera ya no tiene cupo o ya no está activa. Recarga la página.`
          : $localize`:@@clients.page.member.error.last:No pudimos quitar a ${name}:NAME:: la natillera necesita al menos un cliente o ya no está activa. Recarga la página.`;
      case 404:
        return $localize`:@@clients.page.member.error.notFound:No pudimos agregar a ${name}:NAME:: ya no existe. Recarga la página.`;
      case 403:
        return $localize`:@@clients.page.member.error.forbidden:Tu rol no tiene permiso para cambiar los clientes de la natillera.`;
      case 0:
      case 408:
        return $localize`:@@clients.page.member.error.network:No pudimos guardar el cambio de ${name}:NAME:. Revisa tu conexión e inténtalo de nuevo.`;
      default:
        return $localize`:@@clients.page.member.error.unknown:No pudimos guardar el cambio de ${name}:NAME:. Inténtalo de nuevo en unos minutos.`;
    }
  });
}
