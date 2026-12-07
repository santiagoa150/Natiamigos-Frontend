import { Pipe, PipeTransform } from '@angular/core';
import { formatPhone } from '../../domain/client';

/**
 * PhonePipe shows a phone number the way it is read in Colombia: "300 123 4567", or
 * "+57 300 123 4567" with the country code. Other numbers are shown as they are.
 */
@Pipe({ name: 'phone' })
export class PhonePipe implements PipeTransform {
  transform(phone: string | null | undefined): string {
    return formatPhone(phone);
  }
}
