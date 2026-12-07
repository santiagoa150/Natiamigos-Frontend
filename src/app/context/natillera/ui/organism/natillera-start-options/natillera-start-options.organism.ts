import { DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { CopCurrencyPipe } from '../../../../../shared/ui/pipe/cop-currency.pipe';
import { Natillera } from '../../../domain/natillera';

/** Value of the `desde` query param that starts a natillera with every term empty. */
export const START_FROM_SCRATCH = 'cero';

/**
 * NatilleraStartOptions offers the two ways to start a natillera: from scratch, or from the latest
 * finished one, whose terms are copied and can be edited before creating it.
 */
@Component({
  selector: 'app-natillera-start-options',
  imports: [RouterLink, Icon, DecimalPipe, CopCurrencyPipe],
  templateUrl: './natillera-start-options.organism.html',
})
export class NatilleraStartOptions {
  readonly latestFinished = input<Natillera | null>(null);
  readonly suggestedYear = input.required<number>();

  protected readonly fromScratch = START_FROM_SCRATCH;
}
