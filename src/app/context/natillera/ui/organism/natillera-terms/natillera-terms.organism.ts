import { DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { CopCurrencyPipe } from '../../../../../shared/ui/pipe/cop-currency.pipe';
import { Natillera } from '../../../domain/natillera';

/**
 * NatilleraTerms shows the configuration a natillera is run by: contributions, fines, loan interest
 * and management commission.
 */
@Component({
  selector: 'app-natillera-terms',
  imports: [Icon, DecimalPipe, CopCurrencyPipe],
  templateUrl: './natillera-terms.organism.html',
})
export class NatilleraTerms {
  readonly natillera = input.required<Natillera>();
}
