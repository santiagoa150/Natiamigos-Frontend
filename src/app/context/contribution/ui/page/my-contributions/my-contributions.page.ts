import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { resourceAppError } from '../../../../../shared/ui/signal/resource-error';
import { StatementErrorCodes } from '../../../domain/client-statement';
import { ContributionRepository } from '../../../domain/contribution.repository';
import { ClientStatementOrganism } from '../../organism/client-statement/client-statement.organism';

/** Why there is nothing to show the client. */
type EmptyReason = 'notLinked' | 'noNatillera' | 'notMember';

/**
 * MyContributionsPage is the CLIENT module: what the client the user is linked to contributed to
 * the active natillera, month by month. Clients only see the active natillera; when the user is
 * not linked to a client, no natillera is active or the client does not take part in it, the page
 * says so.
 */
@Component({
  selector: 'app-my-contributions-page',
  imports: [Icon, ClientStatementOrganism],
  templateUrl: './my-contributions.page.html',
})
export class MyContributionsPage {
  private readonly repository = inject(ContributionRepository);

  protected readonly statement = rxResource({ stream: () => this.repository.getOwnStatement() });

  /** Why there is nothing to show, when the API says there is nothing; null on other errors. */
  protected readonly emptyReason = computed<EmptyReason | null>(() => {
    const error = resourceAppError(this.statement.error());
    switch (error?.code) {
      case StatementErrorCodes.userWithoutClient:
        return 'notLinked';
      case StatementErrorCodes.noActiveNatillera:
        return 'noNatillera';
      case StatementErrorCodes.clientNotInNatillera:
        return 'notMember';
      default:
        return null;
    }
  });

  /** The first name of the client, to greet it. */
  protected readonly firstName = computed(() =>
    this.statement.hasValue() ? this.statement.value().client.name.split(' ')[0] : '',
  );

  protected retry(): void {
    this.statement.reload();
  }
}
