import { DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../../../../shared/ui/atom/icon/icon.atom';
import { CopCurrencyPipe } from '../../../../../shared/ui/pipe/cop-currency.pipe';
import { Natillera } from '../../../domain/natillera';

/**
 * NatilleraTerms shows the configuration a natillera is run by: contributions, fines, loan interest,
 * management commission and how many clients take part in it.
 */
@Component({
  selector: 'app-natillera-terms',
  imports: [Icon, DecimalPipe, CopCurrencyPipe, RouterLink],
  templateUrl: './natillera-terms.organism.html',
})
export class NatilleraTerms {
  readonly natillera = input.required<Natillera>();
  /** Whether to link to the clients module, for roles that can use it. */
  readonly showClientsLink = input(false);
}
