import { Pipe, PipeTransform } from '@angular/core';

const PESOS = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });

/**
 * PesosPipe writes an amount of pesos with its thousands grouped and without the currency sign,
 * e.g. 2000000 → "2.000.000", for cells that show the sign apart.
 */
@Pipe({ name: 'pesos' })
export class PesosPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return value === null || value === undefined ? '' : PESOS.format(value);
  }
}
