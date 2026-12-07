import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { resourceAppError } from '../../../../../shared/ui/signal/resource-error';
import { CONSOLIDATED_MODULE } from '../../../../contribution/domain/consolidated';
import { ContributionRepository } from '../../../../contribution/domain/contribution.repository';
import { ClientStatementOrganism } from '../../../../contribution/ui/organism/client-statement/client-statement.organism';
import { NatilleraStore } from '../../../../natillera/app/natillera.store';
import { Natillera } from '../../../../natillera/domain/natillera';
import { SystemModuleStore } from '../../../../system-module/app/system-module.store';
import { ClientRepository } from '../../../domain/client.repository';
import { InitialsPipe } from '../../pipe/initials.pipe';
import { PhonePipe } from '../../pipe/phone.pipe';

/** The page the detail was opened from, to go back to it. */
export const FROM_CONSOLIDATED = 'consolidado';

/**
 * ClientDetailPage shows a client: its data and what it contributed, month by month, to the
 * natillera chosen in the top bar. It is opened from the list of clients or from the consolidated.
 * The natilleras the client took part in are listed, to look at any of them.
 */
@Component({
  selector: 'app-client-detail-page',
  imports: [Icon, NgTemplateOutlet, RouterLink, ClientStatementOrganism, InitialsPipe, PhonePipe],
  templateUrl: './client-detail.page.html',
})
export class ClientDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly clients = inject(ClientRepository);
  private readonly contributions = inject(ContributionRepository);
  private readonly modules = inject(SystemModuleStore);
  protected readonly natilleras = inject(NatilleraStore);

  protected readonly clientId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('clientId') ?? '')),
    { initialValue: '' },
  );
  private readonly from = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('desde'))),
    { initialValue: null },
  );

  /** Where "back" goes: the consolidated when the detail was opened from it, else the clients. */
  protected readonly fromConsolidated = computed(() => this.from() === FROM_CONSOLIDATED);
  protected readonly canSeeConsolidated = computed(() =>
    this.modules.isEnabled(CONSOLIDATED_MODULE),
  );

  protected readonly client = rxResource({
    params: () => this.clientId() || undefined,
    stream: ({ params: id }) => this.clients.getById(id),
  });
  protected readonly notFound = computed(
    () => resourceAppError(this.client.error())?.statusCode === 404,
  );

  /** The natilleras the client takes or took part in, from the most recent one. */
  protected readonly memberOf = computed<Natillera[]>(() =>
    this.natilleras.all().filter((natillera) => natillera.clientIds.includes(this.clientId())),
  );
  protected readonly natillera = computed(() => this.natilleras.selected());
  /** Whether the client takes part in the natillera chosen in the top bar. */
  protected readonly isMember = computed(
    () => this.natillera()?.clientIds.includes(this.clientId()) ?? false,
  );

  protected readonly statement = rxResource({
    params: () => {
      const natillera = this.natillera();
      return natillera && this.isMember()
        ? { natilleraId: natillera.id, clientId: this.clientId() }
        : undefined;
    },
    stream: ({ params }) => this.contributions.getStatement(params.natilleraId, params.clientId),
  });

  /** Looks at another natillera of the client, as if chosen in the top bar. */
  protected show(natillera: Natillera): void {
    if (natillera.status === 'ACTIVE') {
      this.natilleras.showCurrent();
    } else {
      this.natilleras.select(natillera.year);
    }
  }

  protected retryClient(): void {
    this.client.reload();
  }

  protected retryStatement(): void {
    this.statement.reload();
  }

  protected retryNatilleras(): void {
    void this.natilleras.load(true);
  }
}
