import { Component, computed, input } from '@angular/core';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { CopCurrencyPipe } from '../../../../../shared/ui/pipe/cop-currency.pipe';
import {
  ClientStatement,
  StatementMonthState,
  statementMonths,
  statementSummary,
} from '../../../domain/client-statement';
import { CONTRIBUTION_MONTHS } from '../../../domain/consolidated';
import { MONTH_NAMES } from '../../month-names';

/** How each state of a month is named and colored. */
const STATES: Readonly<Record<StatementMonthState, { label: string; badge: string }>> = {
  paid: {
    label: $localize`:@@statement.state.paid:Al día`,
    badge: 'bg-primary-50 text-primary-700',
  },
  below: {
    label: $localize`:@@statement.state.below:Bajo el mínimo`,
    badge: 'bg-accent-50 text-accent-800',
  },
  missing: {
    label: $localize`:@@statement.state.missing:Sin aporte`,
    badge: 'bg-danger-50 text-danger-700',
  },
  current: {
    label: $localize`:@@statement.state.current:Este mes`,
    badge: 'bg-info-50 text-info-700',
  },
  upcoming: {
    label: $localize`:@@statement.state.upcoming:Por venir`,
    badge: 'bg-secondary-100 text-secondary-500',
  },
};

/**
 * ClientStatementOrganism shows what a client contributed to a natillera: the totals, and each
 * month from January to November with its contribution, what was saved up to it and how it stands
 * against the monthly minimum.
 */
@Component({
  selector: 'app-client-statement',
  imports: [Icon, CopCurrencyPipe],
  templateUrl: './client-statement.organism.html',
})
export class ClientStatementOrganism {
  readonly statement = input.required<ClientStatement>();
  /** The day the months are judged against; today by default. */
  readonly today = input<Date>(new Date());

  protected readonly MONTH_NAMES = MONTH_NAMES;
  protected readonly STATES = STATES;
  protected readonly CONTRIBUTION_MONTHS = CONTRIBUTION_MONTHS;

  protected readonly months = computed(() => statementMonths(this.statement(), this.today()));
  protected readonly summary = computed(() => statementSummary(this.months()));
  protected readonly minimum = computed(
    () => this.statement().natillera.minimumMonthlyContribution,
  );

  /** The largest amount of the months, or the minimum: the full width of the bars. */
  private readonly scale = computed(() =>
    Math.max(this.minimum(), ...this.months().map(({ amount }) => amount ?? 0), 1),
  );

  protected barWidth(amount: number | null): number {
    return amount === null ? 0 : (amount / this.scale()) * 100;
  }

  protected readonly minimumMark = computed(() => (this.minimum() / this.scale()) * 100);
}
