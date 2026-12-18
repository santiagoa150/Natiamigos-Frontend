import { Component, computed, input } from '@angular/core';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { CopCurrencyPipe } from '../../../../../shared/ui/pipe/cop-currency.pipe';
import { Natillera } from '../../../../natillera/domain/natillera';
import { LedgerRow, contributorsIn, currentMonth, monthTotals } from '../../../domain/consolidated';
import { MONTH_NAMES } from '../../month-names';

/**
 * ConsolidatedSummary shows the figures of a natillera's ledger: the total contributed, the
 * contributions of the running month (or the average per client once the year is over) and how
 * many contributions are under the monthly minimum. The totals count every client.
 */
@Component({
  selector: 'app-consolidated-summary',
  imports: [Icon, CopCurrencyPipe],
  templateUrl: './consolidated-summary.organism.html',
  // The section is laid out by the page, as one of its own children.
  host: { class: 'contents' },
})
export class ConsolidatedSummary {
  readonly natillera = input.required<Natillera>();
  readonly rows = input.required<readonly LedgerRow[]>();
  /** The day the running month is judged against; today by default. */
  readonly today = input<Date>(new Date());

  protected readonly MONTH_NAMES = MONTH_NAMES;

  protected readonly clientCount = computed(() => this.rows().length);
  protected readonly totals = computed(() => monthTotals(this.rows()));
  protected readonly grandTotal = computed(() =>
    this.totals().reduce((total, amount) => total + amount, 0),
  );
  protected readonly averageTotal = computed(() => {
    const count = this.clientCount();
    return count === 0 ? 0 : Math.round(this.grandTotal() / count);
  });

  /** The month running today, when the natillera is this year's. */
  protected readonly runningMonth = computed(() =>
    currentMonth(this.natillera().year, this.today()),
  );
  protected readonly runningMonthContributors = computed(() => {
    const month = this.runningMonth();
    return month === null ? 0 : contributorsIn(this.rows(), month);
  });

  protected readonly minimum = computed(() => this.natillera().minimumMonthlyContribution);
  /** How many contributions are under the natillera's monthly minimum. */
  protected readonly belowMinimumCount = computed(() => {
    const minimum = this.minimum();
    return this.rows().reduce(
      (count, row) =>
        count + row.amounts.filter((amount) => amount !== null && amount < minimum).length,
      0,
    );
  });
}
